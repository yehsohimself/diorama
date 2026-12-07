// Scene for house.png, written by tools/drawing.mjs. Edit freely, then: npm run scene house
//
// Each region is one shape the child drew, read from the photo. Change a
// region's kind (water, grass, tree, trunk, wall, roof, window, sun, sticker, line) or its height to
// change how it rises out of the paper. Heights are in world units: the sheet
// is 2.6 units along its long side. The palette is taken from the drawing.

import { buildDrawingScene } from "../src/scene.js";
import { unpackLabels } from "../src/analyze.js";

export const label = "house";

export const drawing = {
  width: 200,
  height: 133,
  paper: "#f6f6f6",
  regions: [
    { kind: "sun"    , color: "#ffd321", height:  0.05, area:   488, near: [] }, // 1
    { kind: "line"   , color: "#352c2d", height:  0.05, area:   320, near: [] }, // 2
    { kind: "roof"   , color: "#eb3d30", height:  0.22, area:   792, near: [5] }, // 3
    { kind: "line"   , color: "#352c2d", height:  0.05, area:   325, near: [] }, // 4
    { kind: "tree"   , color: "#3a9b47", height:  0.72, area:  1075, near: [9] }, // 5
    { kind: "wall"   , color: "#a0643f", height:  0.53, area:  1753, near: [2, 8, 12] }, // 6
    { kind: "line"   , color: "#352c2d", height:  0.05, area:    30, near: [] }, // 7
    { kind: "line"   , color: "#352c2d", height:  0.05, area:    45, near: [] }, // 8
    { kind: "window" , color: "#2e80dd", height: 0.015, area:    68, near: [5] }, // 9
    { kind: "trunk"  , color: "#a0643f", height:   0.3, area:    99, near: [4, 12] }, // 10
    { kind: "line"   , color: "#352c2d", height:  0.05, area:   353, near: [] }, // 11
    { kind: "line"   , color: "#352c2d", height:  0.05, area:    55, near: [] }, // 12
    { kind: "grass"  , color: "#61c053", height:  0.03, area:  5504, near: [5, 9, 14] }, // 13
    { kind: "line"   , color: "#352c2d", height:  0.05, area:   186, near: [] }, // 14
    { kind: "water"  , color: "#2e80dd", height: -0.05, area:   796, near: [12] }, // 15
  ],
  palette: ["#14121c","#8c7a17","#ffd321","#ffde5c","#1d1a20","#352c2d","#766c64","#812322","#eb3d30","#f17866","#205a32","#3a9b47","#79b876","#583a2c","#a0643f","#be9270","#194a9b","#2e80dd","#71a5dc","#356f3a","#61c053","#94d17e","#98958f","#c8c5bd","#f4f0e7","#2b2738","#4c4658","#7a7088","#a49cb0"],
  // which region each cell belongs to (0 = paper), run-length encoded
  labels: "AP8A/wD/AP8A/wD/AFgBBQDBAQsAuwEPALgBEQC2ARMAtAEVALMBFgCxARgAsAEYAK8BGgCuARoArgEaAK4BGgCvARkArwEZAK8BGQCwARgAsAEYALEBFgCzARUAtAETAEECAgBzAREAQQIEAHQBDgBAAgMDAgIDAHQBCgBBAgIAAQMEAgMAvQICAAEDBgABAgIAuwICAAEDCAABAgIAuQICAwsCAwC3AgIDDQIDALUCAgMPAgMAsgIDAxECAwCwAgMDEwICADEECwBzAgMDFQICAC0EBgUHAHMCAwMXAgIAJwQHBQwAcQICAAEDGQICACQEBgURAAEEAQBsAgIAAQMbAgIAIAQEBRcEAgBqAgIAAQMdAgIAHQQDBRsEAgBnAgMAAQMfAgIAGwQDBRwEAgBmAgMDIgICABkEAwUeBAEAZQIDAyQCAgAYBAIFHwQCAGMCAwMmAgIAFwQBBSAEAgBiAgMDKAICABUEAgUhBAIAYAICAAEDKgIDABMEAgUhBAIAXwICAAEDLAIDABIEAgUiBAIAXQICAAEDLgIDABEEAgUiBAMAWwICAzECAwAQBAIFIwQDAFgCAwMzAgMADwQCBSQEAwBWAgMDNQIDAA0EAgUmBAIAVQIDAzcCAwAMBAIFJwQCAFMCBQM1AgUACgQCBSkEAgBRAkEACAQDBSoEAgBPAkAACgQCBSsEAgBVAgQGMAIEAAsEAgUsBAIAVQYBAgIGMgICAAwEAgUsBAIAVQY1AgIADAQBBS0EAQBWBjUCAgAMBAEFLAQCAFYHAQY0AgIADAQBBSsEAgBXBwIGMwICAAwEAgUpBAIAWAcCBgYICgYjAgIADAQDBSYEAwBZBwIGBQgDCQcIAgYiAgIADQQDBSMEAwBbBwIGBQgCCQkIAQYiAgIADgQDBSAEBABcBwIGBggBCQkIAQYiAgIADwQEBR0EAwBeBwIGBggBCQkIAQYiAgIAEQQHBRcEAwBfBwIGBggCCQgIAQYiAgIAFAQJBREEAgBhBwIGBggCCQgIAQYiAgIAGQQHBQ0EAgBiBwIGBggBCQkIAQYiAgIAHQQFBQkEAwBjBwIGBggBCQgIAgYiAgIAHgQHBQMEBABlBwIGBggCCQEGAggGBiICAgAeBAwAZwcCBgwIBAYjAgIAHgQDCgMEBABpBwIGMwICAB4EAwoEBAIAagcCBjQCAQAeBAMKBAQCAGkGAQcBBjYAHgQDCgQEAgBpBhcLCgYXAB8EAgoEBAIAaQYWCwwGFgAfBAIKBAQCAGkGFgsMBhYAHwQCCgQEAgBpBhULDQYWAB8EAgoEBAIAaQYVCw0GFgAfBAIKBAQCAGkGFQsOBhUAHwQCCgQEAgBpBhULDgYVAB8EAgoEBAIAaQYVCw4GFQAfBAIKBAQCAGkGFQsOBhUAHwQCCgQEAgBpBhULDgYVAB8EAgoEBAIAaQYVCw4GEgwCBgEAHwQCCgQEAgBqBhULDQYSDAIAIAQCCgQEAgBqCwEGFAsNBhIMAgAgBAIKBAQCAGoLAQYUCw0GEgwCACAEAgoEBAIAagsCBhMLDQYSDAIAHwoBBAEKBQQCAGoLAgYTCw0GEgwCAB8KBwQCAGoLAgYTCw0GEgwCAB8KBwQCACMNAQBGCwIGEwsMBhMMAgAfBAIKBQQCAB8NBQBGCwIGEwsMBhMMAgAfBAMKAwQDAAENAwAWDQoARgsCBhILDgYSDAINCgARDQMAAQQJAAENCAANDSQAMAsDBgULAgYDCxYGBAwHBgUMAw0fAAEECA1FACINAwsjBgQMDwABDSAABg1RAAwNDwACCwUADgsMBgoMCgABDcMABA1pAA0NswADDhMAAw2sAAIOCA8KDgkAAg2nAAEOBQ8XDgUAAQ2jAAEOBA8dDgQAAQ2fAAEOBA8hDgMAAQ2dAAEOAw8kDgMAAQ2bAAEOAw8mDgMAAQ2ZAAEOAw8oDgMNmQ4DDyoOAw2XAAEOAg8sDgIAAQ2WDgIPLg4CDZYOAg8uDgIAAQ2VAAEOAQ8uDgIAAQ2VAAEOAQ8uDgINlgABDgIPLQ4BAAENlwABDgIPKw4CDZkOAw8pDgIAAQ2ZAAEOAw8nDgMNmwABDgMPJQ4DDZAAAQ0MAAEOAw8jDgMNkQABDQ4AAQ4DDyAOAw2SAAENDwABDgQPGw4EAAENkwABDREAAQ4IDxIOBQACDZQAAQ0TAAMOGQABDZcAAQ0aAAoOAQAJDZgAAg3GAAINxgACDcYAAg3GAAI=",
};

export function build(rnd) {
  return buildDrawingScene({ ...drawing, labels: unpackLabels(drawing.labels, drawing.width * drawing.height) }, rnd);
}
