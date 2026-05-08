/** ElevenLabs voice ID used across all platforms */
export const ELEVENLABS_VOICE_ID = 'IES4nrmZdUBHByLBde0P';

/** ElevenLabs multilingual model */
export const ELEVENLABS_MODEL_ID = 'eleven_multilingual_v2';

/** Arabic letter groups for gesture prediction */
export const ARABIC_LETTER_GROUPS = {
  ALEF_GROUP: ['ا', 'أ', 'إ', 'آ'],
  BA_GROUP: ['ب', 'ت', 'ث'],
  JEEM_GROUP: ['ج', 'ح', 'خ'],
  DAL_GROUP: ['د', 'ذ'],
  RA_GROUP: ['ر', 'ز'],
  SEEN_GROUP: ['س', 'ش'],
  SAD_GROUP: ['ص', 'ض'],
  TA_GROUP: ['ط', 'ظ'],
  AIN_GROUP: ['ع', 'غ'],
  FA_GROUP: ['ف', 'ق'],
  KAF_GROUP: ['ك', 'ل'],
  MEEM_GROUP: ['م', 'ن'],
  HA_GROUP: ['ه', 'و'],
  YA_GROUP: ['ي', 'ء', 'ى'],
} as const;
