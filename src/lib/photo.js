  let measurements = null
  if (photoType === 'full' && silhouette.detected) {
    const bbox = silhouette.bbox
    // Head width is the most stable measurement in a portrait: dark hair
    // against a plain backdrop survives shadows and pale clothing.
    const headRatio = silhouette.head
      ? (silhouette.head.width * bitmap.width) / (bbox.height * bitmap.height)
      : 0
