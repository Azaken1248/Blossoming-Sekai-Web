import { useEffect, useState } from "react";
import { getMe, type Me } from "../lib/auth";

let current: Promise<Me | null> | null = null;

export const forgetMe = () => {
  current = null;
};

export const useMe = () => {
  const [me, setMe] = useState<Me | null>(null);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    let live = true;
    current ??= getMe().catch(() => null);
    current.then((found) => {
      if (!live) return;
      setMe(found);
      setChecked(true);
    });
    return () => {
      live = false;
    };
  }, []);

  return { me, checked, setMe };
};
