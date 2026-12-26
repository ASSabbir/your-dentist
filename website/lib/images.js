// Photos picked by `npm run images` (Unsplash). Empty until you run it: the site shows designed placeholders meanwhile.
import generated from './images.generated.json';

export const photoFor = (slot) => generated[slot] || null;
export const allPhotos = () => Object.values(generated);
