/**
 * Bound to the RSU ministry Google Form. Run prepareMinistryForm on the blank
 * form, set RSU_MINISTRY_KEY in Script Properties, then run connectMinistryForm.
 * @OnlyCurrentDoc
 */
const FORM_ID = "1JFV8WM6VIsmRoZbtYP42T9Z5FgKLgqRWoXU23M4ZkFw";
const ENDPOINT = "https://pos.sweepacademy.org/api/integrations/rsu-ministry-capacity";
const DEPARTMENTS = ["Child Welfare", "Social Welfare", "Rehabilitation", "PRS", "Family Welfare", "Quality Assurance", "Admin", "Finance & Accounts"];
const OFFER = "Yes, this department can host students";
const ZERO = "No, this department has no places this cycle (0)";
const AUTHORITY = "I am confirming on behalf of the Ministry of Social Welfare";
const PERIOD = "Practicum period agreed with RSU";
const CONTACT = "Your full name";
const EMAIL = "Your official work email";
const SETUP_KEY = "RSU_MINISTRY_KEY";
const CHECKPOINT = "RSU_MINISTRY_LAST_SYNC";

function prepareMinistryForm() {
  const form = ministryForm();
  const existing = form.getItems();
  if (existing.length > 1 || (existing.length === 1 && (existing[0].getType() !== FormApp.ItemType.MULTIPLE_CHOICE ||
    !["", "Untitled Question", "Untitled question"].includes(existing[0].getTitle())))) {
    throw new Error("The form is already set up or contains other questions. Check it before changing anything.");
  }
  form.setTitle("RSU Practicum Placement Confirmation — Ministry of Social Welfare")
    .setDescription("Rivers State University · Department of Social Work\n\nPlease send one response on behalf of the ministry. Confirm the placement limit for each of the eight departments and give the work contact of the field supervisor for each department offering places. RSU staff will use these details for accreditation and placement planning.\n\nPracticumOS: https://pos.sweepacademy.org/")
    .setConfirmationMessage("Thank you. RSU Social Work will review your placement confirmation and follow up if needed.")
    .setPublishingSummary(false)
    .setAllowResponseEdits(false)
    .setShowLinkToRespondAgain(false);

  const first = existing.length ? existing[0].asMultipleChoiceItem() : form.addMultipleChoiceItem();
  first.setTitle("Authority to respond").setChoiceValues([AUTHORITY]).setRequired(true);
  addMinistryText(form, PERIOD, fieldValidation(160));
  addMinistryText(form, CONTACT, fieldValidation(120));
  const emailValidation = FormApp.createTextValidation().requireTextIsEmail().setHelpText("Enter an official work email address.").build();
  addMinistryText(form, EMAIL, emailValidation);

  const slotValidation = FormApp.createTextValidation().requireTextMatchesPattern("^(?:[1-9][0-9]{0,2}|1000)$")
    .setHelpText("Enter a whole number from 1 to 1,000.").build();
  const phoneValidation = FormApp.createTextValidation().requireTextMatchesPattern("^\\+?[0-9]{7,15}$")
    .setHelpText("Enter 7 to 15 digits, with an optional + at the start and no spaces.").build();

  const sections = DEPARTMENTS.map((department) => {
    const start = form.addPageBreakItem().setTitle(department);
    const availability = form.addMultipleChoiceItem().setTitle(question(department, "Can this department host students?")).setRequired(true);
    const details = form.addPageBreakItem().setTitle(`${department} placement and supervisor details`);
    addMinistryText(form, question(department, "Maximum number of students"), slotValidation);
    addMinistryText(form, question(department, "Field supervisor full name"), fieldValidation(120));
    addMinistryText(form, question(department, "Field supervisor job title"), fieldValidation(120));
    addMinistryText(form, question(department, "Field supervisor official work email"), emailValidation);
    addMinistryText(form, question(department, "Field supervisor work phone"), phoneValidation);
    return { start, availability, details };
  });

  sections.forEach(({ availability, details }, index) => {
    const next = sections[index + 1]?.start;
    availability.setChoices([
      availability.createChoice(OFFER, details),
      availability.createChoice(ZERO, next || FormApp.PageNavigationType.SUBMIT),
    ]);
  });
  console.log("Created the questions for all eight ministry departments.");
}

function connectMinistryForm() {
  const form = ministryForm();
  sendMinistryResponses([]);
  const triggers = ScriptApp.getProjectTriggers().map((trigger) => trigger.getHandlerFunction());
  if (!triggers.includes("forwardMinistryResponse")) {
    ScriptApp.newTrigger("forwardMinistryResponse").forForm(form).onFormSubmit().create();
  }
  if (!triggers.includes("syncMinistryResponses")) {
    ScriptApp.newTrigger("syncMinistryResponses").timeBased().everyHours(1).create();
  }
  syncMinistryResponses();
  console.log("PracticumOS verified. Submission and retry triggers are installed.");
}

function forwardMinistryResponse(event) {
  if (event.source.getId() !== FORM_ID) throw new Error("Unexpected form.");
  sendMinistryResponses([mapMinistryResponse(event.response)]);
}

function syncMinistryResponses() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(1000)) return;
  try {
    const properties = PropertiesService.getScriptProperties();
    const checkpoint = Number(properties.getProperty(CHECKPOINT));
    const form = ministryForm();
    const responses = checkpoint ? form.getResponses(new Date(checkpoint - 1000)) : form.getResponses();
    responses.sort((a, b) => a.getTimestamp().getTime() - b.getTimestamp().getTime());
    for (let index = 0; index < responses.length; index += 5) {
      const batch = responses.slice(index, index + 5);
      sendMinistryResponses(batch.map(mapMinistryResponse));
      properties.setProperty(CHECKPOINT, String(batch[batch.length - 1].getTimestamp().getTime()));
    }
  } finally {
    lock.releaseLock();
  }
}

function ministryForm() {
  const form = FormApp.getActiveForm();
  if (!form || form.getId() !== FORM_ID) throw new Error("Use the Apps Script project attached to the ministry placement form.");
  return form;
}

function fieldValidation(max) {
  return FormApp.createTextValidation().requireTextMatchesPattern(`^\\S.{0,${max - 1}}$`)
    .setHelpText(`Enter up to ${max} characters without a leading space.`).build();
}

function addMinistryText(form, title, validation) {
  form.addTextItem().setTitle(title).setRequired(true).setValidation(validation);
}

function question(department, field) {
  return `${department} — ${field}`;
}

function mapMinistryResponse(response) {
  const fields = new Map(response.getItemResponses().map((item) => [item.getItem().getTitle(), String(item.getResponse()).trim()]));
  const departments = DEPARTMENTS.map((name) => {
    const availability = fields.get(question(name, "Can this department host students?"));
    if (availability === ZERO) return { name, slots: 0 };
    if (availability !== OFFER) throw new Error("Missing department availability.");
    return {
      name,
      slots: Number(fields.get(question(name, "Maximum number of students"))),
      supervisor: {
        name: fields.get(question(name, "Field supervisor full name")),
        title: fields.get(question(name, "Field supervisor job title")),
        email: fields.get(question(name, "Field supervisor official work email")),
        phone: fields.get(question(name, "Field supervisor work phone")),
      },
    };
  });
  return { id: response.getId(), submittedAt: response.getTimestamp().toISOString(), period: fields.get(PERIOD),
    contactName: fields.get(CONTACT), contactEmail: fields.get(EMAIL), departments };
}

function sendMinistryResponses(responses) {
  const key = PropertiesService.getScriptProperties().getProperty(SETUP_KEY);
  if (!key) throw new Error("Set the RSU_MINISTRY_KEY script property.");
  const result = UrlFetchApp.fetch(ENDPOINT, {
    method: "post", contentType: "application/json", headers: { Authorization: `Bearer ${key}` },
    payload: JSON.stringify({ formId: FORM_ID, responses }), muteHttpExceptions: true,
  });
  const status = result.getResponseCode();
  if (status !== 200) throw new Error(`PracticumOS responded with HTTP ${status}.`);
}
