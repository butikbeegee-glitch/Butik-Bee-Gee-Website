// ---------------------------------------------------------------------------
//  Butik Bee Gee shop - settings.  Edit ONLY this file to connect the shop.
//
//  FUNCTIONS_URL: 'https://qcgpgeaxfrwocczkwbny.supabase.co/functions/v1',
//    leave EMPTY to run the shop in DEMO mode with sample products
//    (nothing is saved, nothing is real - good for looking and testing).
//    To go live, paste the address of your Supabase functions, which looks like
//        https://YOURPROJECT.supabase.co/functions/v1
//    This is NOT a secret and the website holds NO database key.
//    NEVER paste any key (anon, service_role, sb_secret_..., sk_..., rk_...) into this file.
// ---------------------------------------------------------------------------
window.SHOP_CONFIG = {
  FUNCTIONS_URL: '',

  WHATSAPP_NUMBER: '601113106613',      // digits only, with country code
  HOLD_MINUTES: 15,                     // how long a piece is held while someone shops
  PHOTO_FOLDER: 'photos/',              // product photos live here (file names come from the database)
  LOGO_FILE: 'BBGTL.png',               // same logo file as the main site
  HOME_PAGE: 'index.html'               // your existing home page
};
