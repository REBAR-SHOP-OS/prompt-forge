// Cost transparency for the non-video generators (Audit #4).
//
// Video generation is the only flow that debits the app's credit ledger
// (billing_credit_transactions is written only by the job orchestrator).
// AI Image and Voiceover run on the AI gateway / voice service instead, so
// they have no per-use app-credit price to show. Rather than inventing a
// number, their Generate buttons carry these notes stating the true cost
// source, so no paid-feeling action in the app is price-silent anymore.
export const AI_IMAGE_COST_NOTE =
  'Cost: image generation runs on the AI gateway credit pool — it does not use your video credit balance. If that pool is empty, generation stops with “AI credits exhausted.”'

export const VOICEOVER_COST_NOTE =
  'Cost: voiceover runs on the AI voice service — it does not use your video credit balance.'
