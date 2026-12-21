/**
 * Pairs a Tally title block with the input it labels.
 * @param {string} label Question text shown above the input.
 * @param {string} type Tally input block type.
 * @param {boolean} isRequired Whether the visitor must supply an answer.
 * @param {object=} settings Additional input settings, such as file limits.
 * @return {{type: string, payload: object}[]} Adjacent blocks in display order.
 */
export function inputBlocks(label, type, isRequired, settings = {}) {
  return [
    { type: 'TITLE', payload: { safeHTMLSchema: [[label]] } },
    { type, payload: { isRequired, ...settings } },
  ]
}

/**
 * Returns fresh page properties for the shared Expression of Interest form.
 * Each test can mutate the form without changing another test's inputs.
 */
export function configuredTallyPayload() {
  return {
    formId: 'A7aa0W',
    name: 'BOLD Expression of Interest',
    integrations: [],
    blocks: [
      {
        type: 'FORM_TITLE',
        payload: {
          title: 'BOLD Expression of Interest',
          button: { label: 'Express interest' },
        },
      },

      // The website passes the visitor's Opportunity Route to the shared form.
      { type: 'HIDDEN_FIELDS', payload: { hiddenFields: [{ name: 'route' }] } },
      ...inputBlocks('Full name', 'INPUT_TEXT', true),
      ...inputBlocks('Email', 'INPUT_EMAIL', true),
      ...inputBlocks('Your connection to BOLD’s research', 'TEXTAREA', true),
      ...inputBlocks('Profile links (optional)', 'TEXTAREA', false),
      ...inputBlocks('CV (optional)', 'FILE_UPLOAD', false, {
        allowedFiles: { 'application/*': ['.pdf'] },
        hasMaxFileSize: true,
        maxFileSize: 10,
        maxFileSizeUnit: 'MB',
      }),

      // Only text on the thank-you page can acknowledge a submission.
      { type: 'PAGE_BREAK', payload: { isThankYouPage: true } },
      {
        type: 'TEXT',
        payload: {
          safeHTMLSchema: [
            [
              'Thank you for expressing your interest in BOLD. ' +
                'We may be in touch if a relevant opportunity arises.',
            ],
          ],
        },
      },
    ],
  }
}
