// Colours for showing which kind each region was read as (debug view, page legend).
export const KIND_COLORS = {
  water: [59, 127, 214], sky: [140, 190, 240], grass: [91, 176, 74], tree: [31, 107, 45], trunk: [122, 74, 42], wall: [154, 91, 50],
  roof: [216, 57, 43], window: [120, 200, 240], sun: [245, 197, 24], sticker: [200, 120, 200], line: [29, 27, 34],
};
export const kindColor = (k) => KIND_COLORS[k] || [128, 128, 128];
