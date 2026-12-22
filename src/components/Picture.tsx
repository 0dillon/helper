import { ViewTransition } from "react";

type Props = { requestId: string; kind: "photo" | "bill"; alt: string; className?: string };

/** A request's main picture. It glides between screens, because every screen gives it the same name. */
export function Picture({ requestId, kind, alt, className }: Props) {
  return (
    <ViewTransition name={`picture-${requestId}`} share="glide" default="none">
      {/* eslint-disable-next-line @next/next/no-img-element -- private pictures need the session cookie, which the image optimiser doesn't send */}
      <img src={`/api/images/${requestId}/${kind}`} alt={alt} draggable={false} className={className} />
    </ViewTransition>
  );
}
