'use client';

import { doc, getDoc, onSnapshot } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { useUser, useFirestore } from '@/firebase';
import type { AppUser } from '@/lib/types';

export const useAuth = () => {
  const { user: authUser, isUserLoading: loading } = useUser();
  const firestore = useFirestore();
  const [user, setUser] = useState<AppUser>(null);
  const [isUserLoading, setIsUserLoading] = useState(true);

  useEffect(() => {
    if (loading) {
      setIsUserLoading(true);
      return;
    }

    if (!authUser) {
      setUser(null);
      setIsUserLoading(false);
      return;
    }

    const userDocRef = doc(firestore, 'users', authUser.uid);

    const unsubscribe = onSnapshot(userDocRef, (doc) => {
        if (doc.exists()) {
            setUser(doc.data() as AppUser);
        } else {
            setUser(null);
        }
        setIsUserLoading(false);
    }, () => {
        // Handle error if needed
        setUser(null);
        setIsUserLoading(false);
    });

    return () => unsubscribe();
  }, [authUser, firestore, loading]);

  return { user, authUser, loading: isUserLoading };
};
