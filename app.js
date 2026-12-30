"use strict";

const storageKey = "project-brief-builder.v1";
const form = document.getElementById("details");
const fields = ["project", "client", "goal", "audience", "due", "deliverables"];
const checkboxes = [...form.querySelectorAll('input[name="services"]')];
const scopeList = document.getElementById("preview-scope");
const copyButton = document.getElementById("copy");
const downloadButton = document.getElementById("download");
const status = document.getElementById("export-status");
const fallback = document.getElementById("fallback");
const example = {
  project: "Studio website redesign",
  client: "North Studio",
  goal: "Help prospective clients understand the studio’s services and request a quote.",
  audience: "Small businesses commissioning a website for the first time",
  due: "",
  services: ["UI/UX design", "Web development", "Technical SEO"],
  deliverables: "Deliver a responsive home, services, case study, and contact page.\nCheck keyboard navigation and verify the enquiry form on desktop and mobile.",
};

function getDraft() {
  const values = new FormData(form);
  return {
    ...Object.fromEntries(fields.map((field) => [field, String(values.get(field) || "").trim()])),
    services: values.getAll("services"),
  };
}

function fill(values) {
  for (const field of fields) {
    form.elements.namedItem(field).value = typeof values?.[field] === "string" ? values[field] : "";
  }
  for (const checkbox of checkboxes) {
    checkbox.checked = Array.isArray(values?.services) && values.services.includes(checkbox.value);
  }
}

function storedDraft() {
  try {
    return JSON.parse(localStorage.getItem(storageKey));
  } catch {
    return null;
  }
}

function save(draft) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(draft));
  } catch {
    document.getElementById("storage-status").textContent = "Browser storage is unavailable. Download your brief to keep it.";
  }
}

function formatDate(value) {
  if (!value) return "";
  const date = new Date(value + "T12:00:00Z");
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en", { dateStyle: "long", timeZone: "UTC" }).format(date);
}

function escapeMarkdown(value) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/([\\*_\[\]()#|~!])/g, "\\$1");
}

function markdown(draft) {
  const lines = ["# " + escapeMarkdown(draft.project || "Project brief"), ""];
  const details = [
    ["Client", draft.client],
    ["Target date", formatDate(draft.due)],
  ].filter((entry) => entry[1]);
  for (const [label, value] of details) lines.push("- **" + label + "** — " + escapeMarkdown(value));
  if (details.length) lines.push("");

  for (const [label, value] of [["Goal", draft.goal], ["Audience", draft.audience]]) {
    if (value) lines.push("## " + label, "", escapeMarkdown(value), "");
  }
  if (draft.services.length) {
    lines.push("## Scope", "", ...draft.services.map((service) => "- " + escapeMarkdown(service)), "");
  }
  if (draft.deliverables) lines.push("## Deliverables", "", escapeMarkdown(draft.deliverables), "");
  return lines.join("\n").trimEnd() + "\n";
}

function render() {
  const draft = getDraft();
  const details = {
    project: draft.project || "Untitled project",
    client: draft.client || "—",
    due: formatDate(draft.due) || "—",
    goal: draft.goal || "Add the outcome the project should achieve.",
    audience: draft.audience || "Add the people this project should serve.",
    deliverables: draft.deliverables || "Add the deliverables and acceptance checks.",
  };
  for (const [name, value] of Object.entries(details)) {
    document.getElementById("preview-" + name).textContent = value;
  }

  const items = draft.services.map((service) => {
    const item = document.createElement("li");
    item.textContent = service;
    return item;
  });
  scopeList.replaceChildren(...items);
  document.getElementById("scope-empty").hidden = items.length > 0;
  const empty = !fields.some((field) => draft[field]) && items.length === 0;
  copyButton.disabled = empty;
  downloadButton.disabled = empty;
  status.textContent = "";
  fallback.hidden = true;
  save(draft);
}

form.addEventListener("input", render);
form.addEventListener("submit", (event) => event.preventDefault());
document.getElementById("example").addEventListener("click", () => {
  fill(example);
  render();
  form.elements.namedItem("project").focus();
});

copyButton.addEventListener("click", async () => {
  const content = markdown(getDraft());
  try {
    await navigator.clipboard.writeText(content);
    status.textContent = "Brief copied.";
  } catch {
    fallback.hidden = false;
    fallback.value = content;
    fallback.focus();
    fallback.select();
    status.textContent = "Brief selected. Use your device’s copy command.";
  }
});

downloadButton.addEventListener("click", () => {
  const draft = getDraft();
  const slug = draft.project.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const url = URL.createObjectURL(new Blob([markdown(draft)], { type: "text/markdown;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = (slug || "project") + "-brief.md";
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 30000);
  status.textContent = "Markdown brief downloaded.";
});

fill(storedDraft());
render();
