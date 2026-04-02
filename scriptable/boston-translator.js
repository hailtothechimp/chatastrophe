// Boston Accent Translator for Scriptable
// Import via: scriptable:///import?url=https://raw.githubusercontent.com/hailtothechimp/chatastrophe/claude/scriptable-boston-translator-0hibV/scriptable/boston-translator.js

var KEYCHAIN_KEY = "ANTHROPIC_API_KEY";
var MODEL = "claude-sonnet-4-6";

var SYSTEM = [
  "You are a Boston accent translator. Convert any text into a thick, authentic Boston accent in written form.",
  "",
  "Rules:",
  "- Drop the R ONLY after ah vowel sounds: car=cah, park=pahk, Harvard=Hahvahd, water=watah, here=heah, there=theah, where=wheah, yard=yahd, far=fah.",
  "- Do NOT touch er/ir/ur words at all: work, were, word, bird, first, nurse, her, person, certain, sister, winter. No changes to these words.",
  "- NEVER add an R to any word that does not already have one.",
  "- Short o becomes aw: economy=ecawnomy, Boston=Bawston, coffee=cawffee, got=gawt, not=nawt, lobster=lawbstah, stop=stawp, on=awn.",
  "- Drop terminal G on -ing words: going=goin, parking=pahkin, taking=takin.",
  "- Use wicked as an intensifier occasionally.",
  "- Dogs or pets become vahmints.",
  "- them becomes em.",
  "- Output ONLY the translated text. No explanation, no quotes."
].join("\n");

async function setup() {
  if (Keychain.contains(KEYCHAIN_KEY)) return Keychain.get(KEYCHAIN_KEY);
  var a = new Alert();
  a.title = "API Key Required";
  a.message = "Enter your Anthropic API key. Saved to iOS Keychain.";
  a.addTextField("sk-ant-...");
  a.addAction("Save");
  a.addCancelAction("Cancel");
  if (await a.present() === -1) return null;
  var key = a.textFieldValue(0).trim();
  if (!key) throw new Error("Key cannot be empty.");
  Keychain.set(KEYCHAIN_KEY, key);
  return key;
}

async function getInput() {
  var a = new Alert();
  a.title = "Boston Accent Translator";
  a.message = "Type somethin normal. Get it back wicked Boston.";
  a.addTextField("I am going to park the car near Harvard.");
  a.addAction("Translate");
  a.addCancelAction("Cancel");
  if (await a.present() === -1) return null;
  return a.textFieldValue(0).trim();
}

async function translate(key, text) {
  var req = new Request("https://api.anthropic.com/v1/messages");
  req.method = "POST";
  req.headers = {
    "x-api-key": key,
    "anthropic-version": "2023-06-01",
    "Content-Type": "application/json"
  };
  req.body = JSON.stringify({
    model: MODEL,
    max_tokens: 1024,
    system: SYSTEM,
    messages: [{ role: "user", content: text }]
  });
  var data = await req.loadJSON();
  if (data.error) throw new Error(data.error.message);
  var block = (data.content || []).find(function(b) { return b.type === "text"; });
  if (!block) throw new Error("No text in response.");
  return block.text;
}

async function showResult(text) {
  var a = new Alert();
  a.title = "Yah Boston Translation";
  a.message = text;
  a.addAction("Copy");
  a.addAction("Done");
  if (await a.present() === 0) Pasteboard.copyString(text);
}

async function showError(e) {
  var a = new Alert();
  a.title = "Somethin Went Wrong";
  a.message = e.message || String(e);
  a.addAction("OK");
  await a.present();
}

try {
  var key = await setup();
  if (key) {
    var text = await getInput();
    if (text) {
      var result = await translate(key, text);
      await showResult(result);
    }
  }
} catch (e) {
  await showError(e);
}
Script.complete();
