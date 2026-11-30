import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  BLUEPRINT_LIMITS,
  DEFAULT_BRANDS,
  type BulkEditPayload,
  type CollectionGoal,
  type CollectionGoalDraft,
  type DiecastDraft,
  type DiecastItem,
  type DiecastPhoto,
  type ValuationSnapshot,
} from '../types/diecast';
import { compressImageAsset, createSafeId, getTodayIsoDate, sanitizeDraft, sanitizeText } from '../lib/utils';
import { STARTER_DIECASTS, STARTER_GOALS, STARTER_VALUATION_HISTORY } from '../data/starterGarage';

const LOCAL_STORAGE_KEY = 'diecastsenpai_local_v1';

interface LocalState {
  diecasts: DiecastItem[];
  valuationHistory: ValuationSnapshot[];
  customBrands: string[];
  goals: CollectionGoal[];
}

export interface GalleryPhotoInput {
  id?: string;
  dataUrl: string;
  caption: string;
  isPrimary: boolean;
}

function loadLocalState(): LocalState {
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<LocalState>;
      if (Array.isArray(parsed.diecasts)) {
        return {
          diecasts: parsed.diecasts,
          valuationHistory: Array.isArray(parsed.valuationHistory)
            ? parsed.valuationHistory
            : STARTER_VALUATION_HISTORY,
          customBrands: Array.isArray(parsed.customBrands) ? parsed.customBrands : [],
          goals: Array.isArray(parsed.goals) ? parsed.goals : STARTER_GOALS,
        };
      }
    }
  } catch {
    // Ignore corrupt local state and fall back to starter garage
  }
  return {
    diecasts: STARTER_DIECASTS,
    valuationHistory: STARTER_VALUATION_HISTORY,
    customBrands: [],
    goals: STARTER_GOALS,
  };
}

function saveLocalState(state: LocalState) {
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.warn('Local storage capacity warning:', err);
  }
}

export function useDiecastStore() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [cloudLoading, setCloudLoading] = useState(false);
  const [hasPendingWrites, setHasPendingWrites] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [localState, setLocalState] = useState<LocalState>(() => loadLocalState());
  const [cloudDiecasts, setCloudDiecasts] = useState<DiecastItem[]>([]);
  const [cloudHistory, setCloudHistory] = useState<ValuationSnapshot[]>([]);
  const [cloudCustomBrands, setCloudCustomBrands] = useState<string[]>([]);
  const [cloudGoals, setCloudGoals] = useState<CollectionGoal[]>([]);

  useEffect(() => {
    if (!auth) {
      setAuthReady(true);
      setUser(null);
      return;
    }
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  // Persist local preview state when signed out
  useEffect(() => {
    saveLocalState(localState);
  }, [localState]);

  // Attach real-time offline-cached Firestore listeners when signed in
  useEffect(() => {
    if (!authReady || !user || !db) {
      setCloudDiecasts([]);
      setCloudHistory([]);
      setCloudCustomBrands([]);
      setCloudGoals([]);
      setCloudLoading(false);
      setHasPendingWrites(false);
      return;
    }

    setCloudLoading(true);
    const diecastsPath = `users/${user.uid}/diecasts`;
    const historyPath = `users/${user.uid}/valuationHistory`;
    const prefsDocPath = `users/${user.uid}/preferences/settings`;
    const goalsPath = `users/${user.uid}/goals`;

    const diecastsQ = query(
      collection(db, diecastsPath),
      where('ownerId', '==', user.uid),
      orderBy('updatedAt', 'desc')
    );

    const historyQ = query(
      collection(db, historyPath),
      where('ownerId', '==', user.uid),
      orderBy('recordedDate', 'asc')
    );

    const goalsQ = query(
      collection(db, goalsPath),
      where('ownerId', '==', user.uid),
      orderBy('createdAt', 'asc')
    );

    const unsubDiecasts = onSnapshot(
      diecastsQ,
      { includeMetadataChanges: true },
      (snapshot) => {
        const items: DiecastItem[] = snapshot.docs.map((d) => d.data() as DiecastItem);
        setCloudDiecasts(items);
        setHasPendingWrites(snapshot.metadata.hasPendingWrites);
        setCloudLoading(false);
      },
      (error) => {
        setCloudLoading(false);
        handleFirestoreError(error, OperationType.LIST, diecastsPath);
      }
    );

    const unsubHistory = onSnapshot(
      historyQ,
      (snapshot) => {
        const snaps: ValuationSnapshot[] = snapshot.docs.map((d) => d.data() as ValuationSnapshot);
        setCloudHistory(snaps);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, historyPath);
      }
    );

    const unsubPrefs = onSnapshot(
      doc(db, prefsDocPath),
      (snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.data() as { customBrands?: string[] };
          setCloudCustomBrands(Array.isArray(data.customBrands) ? data.customBrands : []);
        } else {
          setCloudCustomBrands([]);
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, prefsDocPath);
      }
    );

    const unsubGoals = onSnapshot(
      goalsQ,
      (snapshot) => {
        const items: CollectionGoal[] = snapshot.docs.map((d) => d.data() as CollectionGoal);
        setCloudGoals(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, goalsPath);
      }
    );

    return () => {
      unsubDiecasts();
      unsubHistory();
      unsubPrefs();
      unsubGoals();
    };
  }, [authReady, user]);

  const diecasts = user ? cloudDiecasts : localState.diecasts;
  const valuationHistory = user ? cloudHistory : localState.valuationHistory;
  const customBrands = user ? cloudCustomBrands : localState.customBrands;
  const goals = user ? cloudGoals : localState.goals;

  const allBrands = useMemo(() => {
    const merged = new Set<string>([...DEFAULT_BRANDS, ...customBrands]);
    for (const item of diecasts) {
      if (item.brand) merged.add(item.brand);
    }
    return Array.from(merged);
  }, [customBrands, diecasts]);

  const allScales = useMemo(() => {
    const scales = new Set<string>(['1:64', '1:43', '1:24', '1:18']);
    for (const item of diecasts) {
      if (item.scale) scales.add(item.scale);
    }
    return Array.from(scales);
  }, [diecasts]);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    if (!auth) {
      const msg =
        'Firebase is not configured yet. Add your Firebase credentials in .env or firebase-applet-config.json (see README.md).';
      setAuthError(msg);
      return;
    }
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google Sign-In failed.';
      setAuthError(msg);
      throw err;
    }
  }, []);

  const signOutUser = useCallback(async () => {
    setAuthError(null);
    if (!auth) return;
    await signOut(auth);
  }, []);

  const upsertTodayValuationSnapshot = useCallback(
    async (nextItems: DiecastItem[], note = 'Collection valuation update') => {
      const ownedItems = nextItems.filter((i) => !i.isWishlist);
      const today = getTodayIsoDate();
      const totalPurchaseInr = ownedItems.reduce((sum, i) => sum + (Number(i.purchasePriceInr) || 0), 0);
      const totalMarketInr = ownedItems.reduce((sum, i) => sum + (Number(i.marketValueInr) || 0), 0);
      const itemCount = ownedItems.length;
      const snapId = `snap_${today.replace(/-/g, '')}`;

      if (!user || !db) {
        setLocalState((prev) => {
          const existingIdx = prev.valuationHistory.findIndex((s) => s.recordedDate === today);
          const nextSnap: ValuationSnapshot = {
            id: snapId,
            ownerId: 'local',
            recordedDate: today,
            totalPurchaseInr,
            totalMarketInr,
            itemCount,
            note: sanitizeText(note, 160),
          };
          const nextHist = [...prev.valuationHistory];
          if (existingIdx >= 0) {
            nextHist[existingIdx] = nextSnap;
          } else {
            nextHist.push(nextSnap);
          }
          nextHist.sort((a, b) => a.recordedDate.localeCompare(b.recordedDate));
          return { ...prev, valuationHistory: nextHist };
        });
        return;
      }

      const path = `users/${user.uid}/valuationHistory/${snapId}`;
      try {
        const existingSnap = cloudHistory.find((s) => s.id === snapId);
        if (existingSnap) {
          await setDoc(
            doc(db, path),
            {
              totalPurchaseInr,
              totalMarketInr,
              itemCount,
              note: sanitizeText(note, 160),
            },
            { merge: true }
          );
        } else {
          await setDoc(doc(db, path), {
            id: snapId,
            ownerId: user.uid,
            recordedDate: today,
            totalPurchaseInr,
            totalMarketInr,
            itemCount,
            note: sanitizeText(note, 160),
            createdAt: serverTimestamp(),
          });
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, path);
      }
    },
    [cloudHistory, user]
  );

  const addCustomBrand = useCallback(
    async (brandName: string) => {
      const clean = sanitizeText(brandName, BLUEPRINT_LIMITS.MAX_BRAND_LEN);
      if (!clean) return;
      if (DEFAULT_BRANDS.some((b) => b.toLowerCase() === clean.toLowerCase())) return;
      if (customBrands.some((b) => b.toLowerCase() === clean.toLowerCase())) return;

      const updated = [...customBrands, clean].slice(0, BLUEPRINT_LIMITS.MAX_CUSTOM_BRANDS);
      if (!user || !db) {
        setLocalState((prev) => ({ ...prev, customBrands: updated }));
        return;
      }
      const path = `users/${user.uid}/preferences/settings`;
      try {
        await setDoc(doc(db, path), {
          id: 'settings',
          ownerId: user.uid,
          customBrands: updated,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, path);
      }
    },
    [customBrands, user]
  );

  const fetchPhotosForDiecast = useCallback(
    async (diecastId: string): Promise<DiecastPhoto[]> => {
      if (!user || !db) {
        const item = localState.diecasts.find((d) => d.id === diecastId);
        if (item?.localPhotos && item.localPhotos.length > 0) {
          return item.localPhotos;
        }
        if (item?.thumbnailUrl) {
          return [
            {
              id: `photo_${diecastId}_cover`,
              ownerId: 'local',
              diecastId,
              dataUrl: item.thumbnailUrl,
              caption: `${item.make} ${item.model}`,
              isPrimary: true,
              order: 0,
            },
          ];
        }
        return [];
      }

      const path = `users/${user.uid}/diecasts/${diecastId}/photos`;
      try {
        const q = query(
          collection(db, path),
          where('ownerId', '==', user.uid),
          where('diecastId', '==', diecastId),
          orderBy('order', 'asc')
        );
        const snap = await getDocs(q);
        return snap.docs.map((d) => d.data() as DiecastPhoto);
      } catch (error) {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    },
    [localState.diecasts, user]
  );

  const saveDiecast = useCallback(
    async (
      rawDraft: DiecastDraft,
      existingId?: string,
      galleryPhotos: GalleryPhotoInput[] = [],
      removedPhotoIds: string[] = []
    ) => {
      const draft = sanitizeDraft(rawDraft);
      await addCustomBrand(draft.brand);

      const limitedPhotos = galleryPhotos.slice(0, BLUEPRINT_LIMITS.MAX_PHOTOS_PER_ITEM);
      const primaryPhoto = limitedPhotos.find((p) => p.isPrimary) || limitedPhotos[0];

      let thumbnailUrl = '';
      if (primaryPhoto) {
        if (primaryPhoto.dataUrl.startsWith('/src/assets/')) {
          thumbnailUrl = primaryPhoto.dataUrl;
        } else {
          thumbnailUrl = await compressImageAsset(
            primaryPhoto.dataUrl,
            480,
            BLUEPRINT_LIMITS.MAX_THUMBNAIL_BYTES,
            0.74
          );
        }
      }

      if (!user || !db) {
        const id = existingId || createSafeId('dc');
        const preparedPhotos: DiecastPhoto[] = await Promise.all(
          limitedPhotos.map(async (p, index) => {
            const compressed = p.dataUrl.startsWith('/src/assets/')
              ? p.dataUrl
              : await compressImageAsset(p.dataUrl, 1024, BLUEPRINT_LIMITS.MAX_PHOTO_BYTES, 0.78);
            return {
              id: p.id || createSafeId('ph'),
              ownerId: 'local',
              diecastId: id,
              dataUrl: compressed,
              caption: sanitizeText(p.caption || '', BLUEPRINT_LIMITS.MAX_CAPTION_LEN),
              isPrimary: primaryPhoto ? p === primaryPhoto : index === 0,
              order: index,
            };
          })
        );

        const nextItem: DiecastItem = {
          id,
          ownerId: 'local',
          ...draft,
          thumbnailUrl,
          photoCount: preparedPhotos.length,
          localPhotos: preparedPhotos,
        };

        const nextDiecasts = existingId
          ? localState.diecasts.map((item) => (item.id === existingId ? nextItem : item))
          : [nextItem, ...localState.diecasts];

        setLocalState((prev) => ({
          ...prev,
          diecasts: nextDiecasts,
        }));
        await upsertTodayValuationSnapshot(nextDiecasts, `${existingId ? 'Updated' : 'Added'} ${draft.make} ${draft.model}`);
        return id;
      }

      const id = existingId || createSafeId('dc');
      const diecastPath = `users/${user.uid}/diecasts/${id}`;

      try {
        const batch = writeBatch(db);
        const diecastRef = doc(db, diecastPath);

        if (existingId) {
          batch.update(diecastRef, {
            ...draft,
            thumbnailUrl,
            photoCount: limitedPhotos.length,
            updatedAt: serverTimestamp(),
          });
        } else {
          batch.set(diecastRef, {
            id,
            ownerId: user.uid,
            ...draft,
            thumbnailUrl,
            photoCount: limitedPhotos.length,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        for (const removedId of removedPhotoIds) {
          const rmRef = doc(db, `users/${user.uid}/diecasts/${id}/photos/${removedId}`);
          batch.delete(rmRef);
        }

        for (let index = 0; index < limitedPhotos.length; index++) {
          const p = limitedPhotos[index];
          const isPrim = primaryPhoto ? p === primaryPhoto : index === 0;
          const caption = sanitizeText(p.caption || '', BLUEPRINT_LIMITS.MAX_CAPTION_LEN);

          if (p.id && !p.id.startsWith('photo_starter_')) {
            const pRef = doc(db, `users/${user.uid}/diecasts/${id}/photos/${p.id}`);
            batch.update(pRef, {
              caption,
              isPrimary: isPrim,
              order: index,
            });
          } else {
            const newPhotoId = createSafeId('ph');
            const compressed = p.dataUrl.startsWith('/src/assets/')
              ? p.dataUrl
              : await compressImageAsset(p.dataUrl, 1024, BLUEPRINT_LIMITS.MAX_PHOTO_BYTES, 0.78);
            const pRef = doc(db, `users/${user.uid}/diecasts/${id}/photos/${newPhotoId}`);
            batch.set(pRef, {
              id: newPhotoId,
              ownerId: user.uid,
              diecastId: id,
              dataUrl: compressed,
              caption,
              isPrimary: isPrim,
              order: index,
              createdAt: serverTimestamp(),
            });
          }
        }

        await batch.commit();

        const projectedItem: DiecastItem = {
          id,
          ownerId: user.uid,
          ...draft,
          thumbnailUrl,
          photoCount: limitedPhotos.length,
        };
        const projectedList = existingId
          ? cloudDiecasts.map((d) => (d.id === existingId ? projectedItem : d))
          : [projectedItem, ...cloudDiecasts];
        await upsertTodayValuationSnapshot(projectedList, `${existingId ? 'Updated' : 'Added'} ${draft.make} ${draft.model}`);
        return id;
      } catch (error) {
        handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, diecastPath);
      }
    },
    [addCustomBrand, cloudDiecasts, localState.diecasts, upsertTodayValuationSnapshot, user]
  );

  const deleteDiecast = useCallback(
    async (diecastId: string) => {
      if (!user || !db) {
        const nextDiecasts = localState.diecasts.filter((d) => d.id !== diecastId);
        setLocalState((prev) => ({ ...prev, diecasts: nextDiecasts }));
        await upsertTodayValuationSnapshot(nextDiecasts, 'Removed diecast from garage');
        return;
      }

      const diecastPath = `users/${user.uid}/diecasts/${diecastId}`;
      try {
        const photos = await fetchPhotosForDiecast(diecastId);
        const batch = writeBatch(db);
        for (const photo of photos) {
          batch.delete(doc(db, `users/${user.uid}/diecasts/${diecastId}/photos/${photo.id}`));
        }
        batch.delete(doc(db, diecastPath));
        await batch.commit();

        const nextDiecasts = cloudDiecasts.filter((d) => d.id !== diecastId);
        await upsertTodayValuationSnapshot(nextDiecasts, 'Removed diecast from garage');
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, diecastPath);
      }
    },
    [cloudDiecasts, fetchPhotosForDiecast, localState.diecasts, upsertTodayValuationSnapshot, user]
  );

  const bulkUpdateDiecasts = useCallback(
    async (ids: string[], payload: BulkEditPayload) => {
      if (ids.length === 0) return;
      const targetSet = new Set(ids);

      const computeNextItem = (item: DiecastItem): DiecastItem => {
        let nextMarket = item.marketValueInr;
        const amt = Number(payload.marketValueAmount) || 0;
        if (payload.marketValueMode === 'set') {
          nextMarket = Math.max(0, Math.min(BLUEPRINT_LIMITS.MAX_PRICE_INR, amt));
        } else if (payload.marketValueMode === 'adjust-percent') {
          nextMarket = Math.max(0, Math.min(BLUEPRINT_LIMITS.MAX_PRICE_INR, Math.round(item.marketValueInr * (1 + amt / 100))));
        } else if (payload.marketValueMode === 'adjust-inr') {
          nextMarket = Math.max(0, Math.min(BLUEPRINT_LIMITS.MAX_PRICE_INR, Math.round(item.marketValueInr + amt)));
        }

        const nextWishlist =
          payload.isWishlistAction === 'owned'
            ? false
            : payload.isWishlistAction === 'wishlist'
            ? true
            : Boolean(item.isWishlist);
        const nextPurchaseDate =
          item.isWishlist && !nextWishlist && !item.purchaseDate
            ? getTodayIsoDate()
            : item.purchaseDate;

        return {
          ...item,
          brand: payload.brand ? sanitizeText(payload.brand, BLUEPRINT_LIMITS.MAX_BRAND_LEN) : item.brand,
          scale: payload.scale ? sanitizeText(payload.scale, BLUEPRINT_LIMITS.MAX_SCALE_LEN) : item.scale,
          year: payload.year ? Math.max(BLUEPRINT_LIMITS.MIN_YEAR, Math.min(BLUEPRINT_LIMITS.MAX_YEAR, Math.round(payload.year))) : item.year,
          condition: payload.condition || item.condition,
          editionTier: payload.editionTier || item.editionTier || 'Standard',
          bodyStyle: payload.bodyStyle || item.bodyStyle,
          storageLocation:
            payload.storageLocation !== undefined
              ? sanitizeText(payload.storageLocation, BLUEPRINT_LIMITS.MAX_STORAGE_LEN)
              : item.storageLocation || '',
          isWishlist: nextWishlist,
          purchaseDate: nextPurchaseDate,
          marketValueInr: nextMarket,
        };
      };

      if (payload.brand) {
        await addCustomBrand(payload.brand);
      }

      if (!user || !db) {
        const nextDiecasts = localState.diecasts.map((item) =>
          targetSet.has(item.id) ? computeNextItem(item) : item
        );
        setLocalState((prev) => ({ ...prev, diecasts: nextDiecasts }));
        await upsertTodayValuationSnapshot(nextDiecasts, `Bulk edited ${ids.length} models`);
        return;
      }

      const path = `users/${user.uid}/diecasts`;
      try {
        const targetItems = cloudDiecasts.filter((d) => targetSet.has(d.id));
        const nextAll = cloudDiecasts.map((d) => (targetSet.has(d.id) ? computeNextItem(d) : d));

        for (let i = 0; i < targetItems.length; i += 400) {
          const chunk = targetItems.slice(i, i + 400);
          const batch = writeBatch(db);
          for (const item of chunk) {
            const updated = computeNextItem(item);
            const patch: Record<string, unknown> = {
              brand: updated.brand,
              scale: updated.scale,
              year: updated.year,
              condition: updated.condition,
              marketValueInr: updated.marketValueInr,
              purchaseDate: updated.purchaseDate,
              updatedAt: serverTimestamp(),
            };
            if (payload.editionTier) patch.editionTier = updated.editionTier;
            if (payload.bodyStyle) patch.bodyStyle = updated.bodyStyle;
            if (payload.storageLocation !== undefined) patch.storageLocation = updated.storageLocation;
            if (payload.isWishlistAction && payload.isWishlistAction !== 'keep') {
              patch.isWishlist = Boolean(updated.isWishlist);
            }
            batch.update(doc(db, `users/${user.uid}/diecasts/${item.id}`), patch);
          }
          await batch.commit();
        }
        await upsertTodayValuationSnapshot(nextAll, `Bulk edited ${ids.length} models`);
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [addCustomBrand, cloudDiecasts, localState.diecasts, upsertTodayValuationSnapshot, user]
  );

  const acquireWishlistItem = useCallback(
    async (diecastId: string, purchasePriceInr?: number) => {
      const target = diecasts.find((d) => d.id === diecastId);
      if (!target) return;

      const nextPurchasePrice =
        purchasePriceInr !== undefined && Number.isFinite(purchasePriceInr)
          ? Math.max(0, Math.min(BLUEPRINT_LIMITS.MAX_PRICE_INR, Math.round(purchasePriceInr * 100) / 100))
          : target.purchasePriceInr > 0
          ? target.purchasePriceInr
          : target.marketValueInr;
      const nextPurchaseDate = target.purchaseDate || getTodayIsoDate();

      if (!user || !db) {
        const nextDiecasts = localState.diecasts.map((d) =>
          d.id === diecastId
            ? {
                ...d,
                isWishlist: false,
                purchasePriceInr: nextPurchasePrice,
                purchaseDate: nextPurchaseDate,
              }
            : d
        );
        setLocalState((prev) => ({ ...prev, diecasts: nextDiecasts }));
        await upsertTodayValuationSnapshot(
          nextDiecasts,
          `Acquired ${target.make} ${target.model} from wishlist`
        );
        return;
      }

      const path = `users/${user.uid}/diecasts/${diecastId}`;
      try {
        await updateDoc(doc(db, path), {
          isWishlist: false,
          purchasePriceInr: nextPurchasePrice,
          purchaseDate: nextPurchaseDate,
          updatedAt: serverTimestamp(),
        });
        const nextAll = cloudDiecasts.map((d) =>
          d.id === diecastId
            ? {
                ...d,
                isWishlist: false,
                purchasePriceInr: nextPurchasePrice,
                purchaseDate: nextPurchaseDate,
              }
            : d
        );
        await upsertTodayValuationSnapshot(
          nextAll,
          `Acquired ${target.make} ${target.model} from wishlist`
        );
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [cloudDiecasts, diecasts, localState.diecasts, upsertTodayValuationSnapshot, user]
  );

  const bulkDeleteDiecasts = useCallback(
    async (ids: string[]) => {
      if (ids.length === 0) return;
      const targetSet = new Set(ids);

      if (!user || !db) {
        const nextDiecasts = localState.diecasts.filter((d) => !targetSet.has(d.id));
        setLocalState((prev) => ({ ...prev, diecasts: nextDiecasts }));
        await upsertTodayValuationSnapshot(nextDiecasts, `Deleted ${ids.length} models`);
        return;
      }

      const path = `users/${user.uid}/diecasts`;
      try {
        for (const id of ids) {
          const photos = await fetchPhotosForDiecast(id);
          const batch = writeBatch(db);
          for (const p of photos) {
            batch.delete(doc(db, `users/${user.uid}/diecasts/${id}/photos/${p.id}`));
          }
          batch.delete(doc(db, `users/${user.uid}/diecasts/${id}`));
          await batch.commit();
        }
        const nextAll = cloudDiecasts.filter((d) => !targetSet.has(d.id));
        await upsertTodayValuationSnapshot(nextAll, `Deleted ${ids.length} models`);
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, path);
      }
    },
    [cloudDiecasts, fetchPhotosForDiecast, localState.diecasts, upsertTodayValuationSnapshot, user]
  );

  const importItems = useCallback(
    async (drafts: DiecastDraft[], withStarterPhotos = false) => {
      if (drafts.length === 0) return 0;

      if (!user || !db) {
        const newItems: DiecastItem[] = drafts.map((raw, idx) => {
          const clean = sanitizeDraft(raw);
          const starter = withStarterPhotos ? STARTER_DIECASTS[idx] : undefined;
          return {
            id: createSafeId('dc'),
            ownerId: 'local',
            ...clean,
            thumbnailUrl: starter?.thumbnailUrl || '',
            photoCount: starter?.thumbnailUrl ? 1 : 0,
          };
        });
        const nextDiecasts = [...newItems, ...localState.diecasts];
        setLocalState((prev) => ({ ...prev, diecasts: nextDiecasts }));
        await upsertTodayValuationSnapshot(nextDiecasts, `Imported ${newItems.length} models`);
        return newItems.length;
      }

      const firestore = db;
      const path = `users/${user.uid}/diecasts`;
      try {
        const createdItems: DiecastItem[] = [];
        for (let i = 0; i < drafts.length; i += 200) {
          const chunk = drafts.slice(i, i + 200);
          const batch = writeBatch(firestore);
          chunk.forEach((raw, idx) => {
            const clean = sanitizeDraft(raw);
            const id = createSafeId('dc');
            const starter = withStarterPhotos ? STARTER_DIECASTS[i + idx] : undefined;
            const thumb = starter?.thumbnailUrl || '';
            const item: DiecastItem = {
              id,
              ownerId: user.uid,
              ...clean,
              thumbnailUrl: thumb,
              photoCount: thumb ? 1 : 0,
            };
            createdItems.push(item);
            batch.set(doc(firestore, `users/${user.uid}/diecasts/${id}`), {
              ...item,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
            if (thumb) {
              const phId = createSafeId('ph');
              batch.set(doc(firestore, `users/${user.uid}/diecasts/${id}/photos/${phId}`), {
                id: phId,
                ownerId: user.uid,
                diecastId: id,
                dataUrl: thumb,
                caption: `${clean.make} ${clean.model}`,
                isPrimary: true,
                order: 0,
                createdAt: serverTimestamp(),
              });
            }
          });
          await batch.commit();
        }
        const nextAll = [...createdItems, ...cloudDiecasts];
        await upsertTodayValuationSnapshot(nextAll, `Imported ${createdItems.length} models`);
        return createdItems.length;
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    },
    [cloudDiecasts, localState.diecasts, upsertTodayValuationSnapshot, user]
  );

  const loadStarterGarageToCloud = useCallback(async () => {
    const drafts: DiecastDraft[] = STARTER_DIECASTS.map((item) =>
      sanitizeDraft({
        brand: item.brand,
        make: item.make,
        model: item.model,
        year: item.year,
        scale: item.scale,
        barcode: item.barcode,
        condition: item.condition,
        purchasePriceInr: item.purchasePriceInr,
        marketValueInr: item.marketValueInr,
        purchaseDate: item.purchaseDate,
        notes: item.notes,
        colorName: item.colorName,
        colorHex: item.colorHex,
        editionTier: item.editionTier,
        serialNumber: item.serialNumber,
        bodyStyle: item.bodyStyle,
        storageLocation: item.storageLocation,
        isWishlist: Boolean(item.isWishlist),
      })
    );

    if (user && db) {
      // Also seed historical valuation snapshots so the dashboard chart shows multi-month history immediately
      const batch = writeBatch(db);
      for (const snap of STARTER_VALUATION_HISTORY) {
        const ref = doc(db, `users/${user.uid}/valuationHistory/${snap.id}`);
        batch.set(ref, {
          ...snap,
          ownerId: user.uid,
          createdAt: serverTimestamp(),
        });
      }
      try {
        await batch.commit();
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}/valuationHistory`);
      }
    }

    return importItems(drafts, true);
  }, [importItems, user]);

  const syncLocalItemsToCloud = useCallback(async () => {
    if (!user || localState.diecasts.length === 0) return 0;
    let count = 0;
    for (const item of localState.diecasts) {
      const photos: GalleryPhotoInput[] =
        item.localPhotos && item.localPhotos.length > 0
          ? item.localPhotos.map((p) => ({
              dataUrl: p.dataUrl,
              caption: p.caption,
              isPrimary: p.isPrimary,
            }))
          : item.thumbnailUrl
          ? [{ dataUrl: item.thumbnailUrl, caption: `${item.make} ${item.model}`, isPrimary: true }]
          : [];
      await saveDiecast(
        sanitizeDraft({
          brand: item.brand,
          make: item.make,
          model: item.model,
          year: item.year,
          scale: item.scale,
          barcode: item.barcode,
          condition: item.condition,
          purchasePriceInr: item.purchasePriceInr,
          marketValueInr: item.marketValueInr,
          purchaseDate: item.purchaseDate,
          notes: item.notes,
          colorName: item.colorName,
          colorHex: item.colorHex,
          editionTier: item.editionTier,
          serialNumber: item.serialNumber,
          bodyStyle: item.bodyStyle,
          storageLocation: item.storageLocation,
          isWishlist: Boolean(item.isWishlist),
        }),
        undefined,
        photos,
        []
      );
      count++;
    }
    return count;
  }, [localState.diecasts, saveDiecast, user]);

  const saveGoal = useCallback(
    async (rawDraft: CollectionGoalDraft, existingId?: string) => {
      const cleanTitle =
        sanitizeText(rawDraft.title || 'Collection Goal', BLUEPRINT_LIMITS.MAX_GOAL_TITLE_LEN) ||
        'Collection Goal';
      const cleanType = rawDraft.type === 'target_value' ? 'target_value' : 'total_count';
      const cleanBrand =
        sanitizeText(rawDraft.brandFilter || 'ALL', BLUEPRINT_LIMITS.MAX_BRAND_LEN) || 'ALL';
      const rawTarget = Number(rawDraft.targetAmount) || 1;
      const cleanTarget =
        cleanType === 'total_count'
          ? Math.max(1, Math.min(BLUEPRINT_LIMITS.MAX_GOAL_TARGET, Math.round(rawTarget)))
          : Math.max(
              1,
              Math.min(BLUEPRINT_LIMITS.MAX_GOAL_TARGET, Math.round(rawTarget * 100) / 100)
            );

      const id = existingId || createSafeId('goal');

      if (!user || !db) {
        setLocalState((prev) => {
          const nextGoal: CollectionGoal = {
            id,
            ownerId: 'local',
            title: cleanTitle,
            type: cleanType,
            targetAmount: cleanTarget,
            brandFilter: cleanBrand,
          };
          const exists = prev.goals.some((g) => g.id === id);
          return {
            ...prev,
            goals: exists
              ? prev.goals.map((g) => (g.id === id ? nextGoal : g))
              : [...prev.goals, nextGoal],
          };
        });
        return;
      }

      const path = `users/${user.uid}/goals/${id}`;
      try {
        if (existingId) {
          await updateDoc(doc(db, path), {
            title: cleanTitle,
            type: cleanType,
            targetAmount: cleanTarget,
            brandFilter: cleanBrand,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(doc(db, path), {
            id,
            ownerId: user.uid,
            title: cleanTitle,
            type: cleanType,
            targetAmount: cleanTarget,
            brandFilter: cleanBrand,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (error) {
        handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
      }
    },
    [user]
  );

  const deleteGoal = useCallback(
    async (goalId: string) => {
      if (!user || !db) {
        setLocalState((prev) => ({
          ...prev,
          goals: prev.goals.filter((g) => g.id !== goalId),
        }));
        return;
      }

      const path = `users/${user.uid}/goals/${goalId}`;
      try {
        await deleteDoc(doc(db, path));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, path);
      }
    },
    [user]
  );

  return {
    user,
    authReady,
    cloudLoading,
    hasPendingWrites,
    authError,
    diecasts,
    valuationHistory,
    goals,
    allBrands,
    allScales,
    customBrands,
    localItemsCount: localState.diecasts.length,
    signInWithGoogle,
    signOutUser,
    saveDiecast,
    deleteDiecast,
    bulkUpdateDiecasts,
    bulkDeleteDiecasts,
    acquireWishlistItem,
    fetchPhotosForDiecast,
    upsertTodayValuationSnapshot,
    addCustomBrand,
    importItems,
    loadStarterGarageToCloud,
    syncLocalItemsToCloud,
    saveGoal,
    deleteGoal,
  };
}
