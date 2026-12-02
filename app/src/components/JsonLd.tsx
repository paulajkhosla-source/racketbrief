import React from "react";
import { serializeJsonLd, type JsonLd as JsonLdData } from "@/lib/jsonld";

/** Server-rendered structured data. `<` is escaped so catalogue text can never close the script tag. */
export function JsonLd({ data }: { data: JsonLdData | JsonLdData[] }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }}
    />
  );
}
