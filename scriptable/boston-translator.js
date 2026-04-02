// Boston Accent Translator — Scriptable script for iOS
// On first run, prompts for your Anthropic API key and stores it in iOS Keychain.
// Subsequent runs go straight to the input dialog.

const KEYCHAIN_KEY = "ANTHROPIC_API_KEY";
const API_URL = "https://api.anthropic.com/v1/messages";
const MODEL = "claude-sonnet-4-6";

const SYSTEM_PROMPT = `You are a Boston accent translator. Convert any text into a thick, authentic Boston accent in written form.

Rules:
- Drop the R ONLY after "ah" vowel sounds: car=cah, park=pahk, Harvard=Hahvahd, water=watah, here=heah, there=theah, where=wheah, yard=yahd, far=fah.
- Do NOT touch er/ir/ur words at all. These stay exactly as written: work, were, word, bird, first, nurse, her, person, certain, sister, winter. No changes whatsoever to these words.
- NEVER add an R to any word that does not already have one.
- Short "o" becomes "aw": economy=ecawnomy, Boston=Bawston, coffee=cawffee, common=cawmmon, got=gawt, not=nawt, lobster=lawbstah, stop=stawp, on=awn.
- Drop terminal G on -ing words: going=goin', parking=pahkin', taking=takin'.
- Use "wicked" as an intensifier occasionally.
- Dogs or pets become "vahmints".
- "them" becomes 'em: "I loved them" = "I loved 'em", "give them" = "give 'em".
- Output ONLY the translated text. No explanation, no quotes.`;

async function getApiKey() {
  if (Keychain.contains(KEYCHAIN_KEY)) {
    return Keychain.get(KEYCHAIN_KEY);
  }

  const setupAlert = new Alert();
  setupAlert.title = "Anthropic API Key Required";
  setupAlert.message =
    "Enter your Anthropic API key. It will be stored securely in iOS Keychain and never leaves your device.";
  setupAlert.addTextField("sk-ant-...");
  setupAlert.addAction("Save");
  setupAlert.addCancelAction("Cancel");

  const choice = await setupAlert.present();
  if (choice === -1) return null;

  const key = setupAlert.textFieldValue(0).trim();
  if (!key) throw new Error("API key cannot be empty.");

  Keychain.set(KEYCHAIN_KEY, key);
  return key;
}

async function getInputText() {
  const inputAlert = new Alert();
  inputAlert.title = "🦞 Boston Accent Translator";
  inputAlert.message = "Type somethin' normal. Get it back wicked Boston.";
  inputAlert.addTextField(
    "I'm going to take the dogs to the dog park after I park the car."
  );
  inputAlert.addAction("Translate it");
  inputAlert.addCancelAction("Cancel");

  const choice = await inputAlert.present();
  if (choice === -1) return null;

  return inputAlert.textFieldValue(0).trim();
}

async function callAnthropicAPI(apiKey, userText) {
  const req = new Request(API_URL);
  req.method = "POST";
  req.headers = {
    "x-api-key": apiKey,
    "anthropic-version": "2023-06-01",
    "Content-Type": "application/json",
  };
  req.body = JSON.stringify({
    model: MODEL,
    max_tokens: 1024,
    system: SYSTEM_PROMPT,
    messages: [{ role: "user", content: userText }],
  });

  const data = await req.loadJSON();

  if (data.error) {
    throw new Error(
      "API error: " + (data.error.message || JSON.stringify(data.error))
    );
  }

  const textBlock = (data.content || []).find((b) => b.type === "text");
  if (!textBlock) throw new Error("Somethin' went sideways — no text in response.");

  return textBlock.text;
}

async function showResult(translatedText) {
  const resultAlert = new Alert();
  resultAlert.title = "Yah Boston Translation";
  resultAlert.message = translatedText;
  resultAlert.addAction("Copy");
  resultAlert.addAction("Done");

  const choice = await resultAlert.present();
  if (choice === 0) {
    Pasteboard.copyString(translatedText);
  }
}

async function showError(err) {
  const errAlert = new Alert();
  errAlert.title = "Somethin' Went Wicked Wrong";
  errAlert.message = err.message || String(err);
  errAlert.addAction("OK");
  await errAlert.present();
}

// ── Main ──────────────────────────────────────────────────────────────────────

try {
  const apiKey = await getApiKey();
  if (!apiKey) {
    Script.complete();
  } else {
    const inputText = await getInputText();
    if (!inputText) {
      Script.complete();
    } else {
      const translated = await callAnthropicAPI(apiKey, inputText);
      await showResult(translated);
      Script.complete();
    }
  }
} catch (err) {
  await showError(err);
  Script.complete();
}
