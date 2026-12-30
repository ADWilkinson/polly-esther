/** Knits off the main thread, so the page never drops one. */
import { knitted } from '/knit.js';
onmessage = ({ data: { stitches, height, id } }) => knitted(stitches, height, (face, picture) => postMessage({ id, face, ...picture }, [picture.image.buffer, picture.whose.buffer]));
