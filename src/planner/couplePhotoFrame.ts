const REQUEST_TEXT =
  "We'd be delighted if you could share a photo of yourselves here on the app. While it's entirely optional, it adds a personal touch and helps us feel like we know you better during the planning process."

/**
 * Empty couple-photo frame. The stripes and card are CSS.
 * Set `src` to an image URL later if a photo should replace the stripes.
 */
export const DEFAULT_COUPLE_PHOTO = {
  src: '',
  title: 'COUPLE PHOTO REQUEST',
  body: REQUEST_TEXT,
  action: '+ Add your photo',
}
