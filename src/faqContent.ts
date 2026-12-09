/*
  FAQ text shared by the How it works page, the FAQ page, and the Leqembi and Kisunla service pages.
  Plain data with no imports, so servicePages.ts can use it too.
*/

export const costFaqAnswer = 'Provider visits with our neurology specialists will be at low to no out-of-pocket cost to you, depending on your insurance coverage. In case you need new labs and imaging exams to confirm a diagnosis or for treatment prescription, their cost will depend on the sites you use and your insurance coverage.'

export const imagingFaqQuestion = 'Is ongoing imaging needed while on treatment? What does that entail?'
export const imagingFaqAnswer = 'Yes, while receiving Leqembi or Kisunla treatment, you will need to have ongoing brain MRIs to monitor the presence of ARIA (amyloid related imaging abnormalities). This helps ensure treatment stays safe and that side effects are monitored appropriately.'

// Shown on both the How it works FAQ and the FAQ page (first under Getting Started).
export const servicesFaqQuestion = 'What services does Local Doctor provide?'
export const servicesFaqAnswer = 'Local Doctor is a virtual Alzheimer\'s clinic focused on accelerating access to life-changing therapies. Our initial focus is evaluation, diagnosis, treatment eligibility, treatment initiation, and required oversight of disease-modifying therapies. Whether you already have a neurologist or you\'re searching for one, Local Doctor is designed to help you find treatment faster. We complement your existing doctors and will work with them as needed.'

export const howFaqItems: Array<[string, string[]]> = [
  [servicesFaqQuestion, [servicesFaqAnswer]],
  ['How much will this cost?', [costFaqAnswer]],
  ['Will I be seeing an MD or NP?', [
    'Our team of neurology specialists is each board-certified and works interchangeably. Appointment matching is subject to your location, availability, and other factors.',
  ]],
  ['What is Local Doctor\'s philosophy on anti-amyloid therapies for Alzheimer\'s disease?', [
    'We believe anti-amyloid therapies represent an important advancement in Alzheimer\'s care, with the potential to meaningfully slow disease progression for appropriately selected patients, particularly those in the early stages of the disease. Clinical trials have demonstrated approximately ~1/3 slower cognitive and functional decline on certain measures over 18 months compared with placebo. However, these therapies are not cures, benefits vary, and treatment carries real risks, including asymptomatic brain swelling or bleeding.',
    'Our approach is to carefully evaluate each patient\'s clinical eligibility, individual risk factors, and treatment goals. We support treatment when the anticipated benefits reasonably outweigh the risks and the patient, informed of the trade-offs, chooses to proceed. Our goal is to ensure the right patients have access to appropriate therapies at the right time.',
  ]],
  [imagingFaqQuestion, [imagingFaqAnswer]],
]
