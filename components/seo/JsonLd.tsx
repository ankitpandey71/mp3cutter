import { serializeJsonLd, type JsonLdGraph } from "@/lib/jsonld";

/** Renders schema.org structured data. A plain <script>: it's data, not code, so not next/script. */
const JsonLd = ({ data }: { data: JsonLdGraph }) => (
  <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }} />
);

export default JsonLd;
