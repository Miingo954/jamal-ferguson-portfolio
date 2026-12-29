"use client";

import { useEffect } from "react";
import { finishSignIn } from "@tensorpass/aiconnect/callback";

export default function TensorPassCallbackPage() {
  useEffect(() => {
    finishSignIn();
  }, []);

  return <main><p>Finishing TensorPass sign-in…</p></main>;
}
