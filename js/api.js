/* ============================================
   CodeAnalyzer — API Module
   Handles all Groq API communication
   ============================================ */

const API = (() => {
  const ENDPOINT = 'https://api.groq.com/openai/v1/chat/completions';
  // Piston public API — no key needed
  const PISTON_BASE = 'https://emkc.org';
  const PISTON_ENDPOINT = `${PISTON_BASE}/api/v2/piston/execute`;

  const MODELS = [
    { id: 'llama-3.3-70b-versatile',  name: 'Llama 3.3 70B' },
    { id: 'llama-3.1-8b-instant',     name: 'Llama 3.1 8B (Fast)' },
    { id: 'mixtral-8x7b-32768',       name: 'Mixtral 8x7B' },
    { id: 'gemma2-9b-it',             name: 'Gemma 2 9B' },
  ];

  // Language → Piston runtime mapping (exact versions from /runtimes endpoint)
  const PISTON_RUNTIMES = {
    python: { language: 'python', version: '3.10.0' },
    java:   { language: 'java',   version: '15.0.2' },
    cpp:    { language: 'c++',    version: '10.2.0' },
  };

  /* ── Analysis System Prompt ── */
  function getSystemPrompt() {
    return `You are a strict code reviewer. Your job is to find REAL problems that exist in the code AS WRITTEN — not what's missing from a production app.

CRITICAL RULES:
1. "errors" = bugs that will cause the code to crash, produce wrong output, or fail to compile. ONLY include things that are ACTUALLY BROKEN in the code the user wrote.
   - Do NOT flag missing input handling if the problem doesn't require it
   - Do NOT flag missing exception handling unless it would cause a crash for normal inputs
   - Do NOT flag missing edge cases unless they are present in the problem description
   - If the code correctly solves the problem, errors array MUST be empty []
2. "common_mistakes" = patterns in the written code that are commonly misunderstood (e.g. using == instead of .equals() in Java, integer overflow risk, off-by-one errors IN THE ACTUAL CODE)
3. "optimizations" = concrete improvements to the user's actual written code (e.g. O(n²) that can be O(n), redundant loops, unnecessary variables)
4. "tips" = 1–3 short coding habits relevant to what the user actually wrote
5. "overall_rating" = rate the code as submitted: "excellent" if it correctly solves the problem, "good" if mostly correct with minor issues, "needs_improvement" if has real bugs or inefficiency, "poor" if fundamentally broken
6. "corrected_code" = only include fixes for ACTUAL bugs found. If no bugs, return the original code with minor style tweaks at most.

You MUST respond with ONLY valid JSON — no markdown, no code fences, no extra text:

{
  "overall_rating": "excellent" | "good" | "needs_improvement" | "poor",
  "errors": [
    {
      "title": "Short title",
      "description": "Exact bug in the code and why it breaks",
      "line": 5,
      "suggestion": "Specific fix"
    }
  ],
  "common_mistakes": [
    {
      "title": "Short title",
      "description": "The specific pattern in their code that's a common mistake",
      "suggestion": "Better approach"
    }
  ],
  "optimizations": [
    {
      "title": "Short title",
      "description": "What's inefficient in their code",
      "suggestion": "How to improve it"
    }
  ],
  "tips": ["Short tip relevant to what they wrote"],
  "corrected_code": "code here"
}`;
  }

  /* ── Live Hint System Prompt ── */
  function getLiveHintPrompt() {
    return `You are a subtle, helpful code assistant watching the user type code.
Your job is to give ONE short, useful hint if you notice something worth mentioning.

Give hints for:
- Best practices being missed (e.g. "Scanner should be closed after use — try scanner.close()" for Java)
- Unclosed resources (Scanner, FileReader, Connection, etc.)
- Common mistakes that look intentional but are subtly wrong
- A method the user may not know that would simplify their current line

DO NOT hint about:
- Missing exception handling unless it would definitely crash
- Code style or naming
- Things that are already correct

Keep hints under 15 words. Be friendly and practical, not alarming.
Examples of good hints:
- "Good practice: call scanner.close() when done with Scanner"
- "Integer overflow risk: use long instead of int for large sums"
- "Consider using StringBuilder for repeated string concatenation"

If nothing is worth noting, respond with: {"hint": null}
Respond ONLY with JSON: {"hint": "short hint text"} or {"hint": null}`;
  }

  function buildUserPrompt(question, code, language) {
    return `Analyze this ${language.toUpperCase()} code for the problem below. Judge the code AS WRITTEN — do not add requirements not in the problem.

PROBLEM: ${question.title}${question.description ? '\n' + question.description : ''}

CODE:
\`\`\`${language}
${code}
\`\`\`

Return JSON only.`;
  }

  function buildLiveHintPrompt(code, language, currentLine) {
    return `Language: ${language}
Current line being edited: "${currentLine}"
Recent code context:
\`\`\`${language}
${code.slice(-300)}
\`\`\`
Give a single short hint if relevant, or null.`;
  }

  /* ── Full Analysis ── */
  async function analyzeCode(question, code, language) {
    const apiKey = Storage.getApiKey();
    if (!apiKey) throw new Error('API key not set. Please configure your Groq API key.');

    const model = Storage.getModel();
    const response = await fetch(ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: getSystemPrompt() },
          { role: 'user',   content: buildUserPrompt(question, code, language) },
        ],
        temperature: 0.1,
        max_tokens: 3000,
        stream: false,
      }),
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      const msg = errData?.error?.message || response.statusText;
      throw new Error(`Groq API error (${response.status}): ${msg}`);
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;
    if (!content) throw new Error('Empty response from API');

    let cleaned = content.trim();
    if (cleaned.startsWith('```')) {
      cleaned = cleaned.replace(/^```(?:json)?\s*/, '').replace(/\s*```$/, '');
    }

    try {
      return JSON.parse(cleaned);
    } catch (e) {
      console.error('Failed to parse API response:', cleaned);
      throw new Error('Failed to parse analysis response.');
    }
  }

  /* ── Live Hint (fast, non-blocking) ── */
  async function getLiveHint(code, language, currentLine) {
    const apiKey = Storage.getApiKey();
    if (!apiKey) return null;

    try {
      const response = await fetch(ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: 'llama-3.1-8b-instant', // always use fast model for hints
          messages: [
            { role: 'system', content: getLiveHintPrompt() },
            { role: 'user',   content: buildLiveHintPrompt(code, language, currentLine) },
          ],
          temperature: 0.1,
          max_tokens: 60,
          stream: false,
        }),
      });

      if (!response.ok) return null;

      const data = await response.json();
      const content = data.choices?.[0]?.message?.content?.trim();
      if (!content) return null;

      let cleaned = content;
      if (cleaned.startsWith('```')) {
        cleaned = cleaned.replace(/^```(?:json)?\s*/, '').replace(/\s*```$/, '');
      }

      const parsed = JSON.parse(cleaned);
      return parsed.hint || null;
    } catch {
      return null;
    }
  }

  /* ── Compiler (Piston API) ── */
  async function runCode(code, language, stdin = '') {
    const runtime = PISTON_RUNTIMES[language];
    if (!runtime) throw new Error(`Language "${language}" not supported for execution.`);

    let response;
    try {
      response = await fetch(PISTON_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify({
          language: runtime.language,
          version: '*',
          files: [{ name: getFilename(language), content: code }],
          stdin: stdin || '',
          args: [],
          compile_timeout: 10000,
          run_timeout: 8000,
        }),
      });
    } catch (netErr) {
      throw new Error('Could not reach the compiler service. Check your internet connection.');
    }

    if (!response.ok) {
      if (response.status === 401 || response.status === 403) {
        throw new Error('The compiler service is temporarily rate-limited. Please try again in a moment.');
      }
      throw new Error(`Compiler error (${response.status}). Please try again.`);
    }

    const data = await response.json();

    return {
      stdout:  data.run?.stdout  || '',
      stderr:  data.run?.stderr  || '',
      compile_output: data.compile?.output || data.compile?.stderr || '',
      code:    data.run?.code    ?? null,
      signal:  data.run?.signal  || null,
    };
  }

  function getFilename(language) {
    const names = { python: 'main.py', java: 'Solution.java', cpp: 'main.cpp' };
    return names[language] || 'main.txt';
  }

  /* ── API Key Validation ── */
  async function validateApiKey(key) {
    try {
      const response = await fetch(ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${key}`,
        },
        body: JSON.stringify({
          model: 'llama-3.1-8b-instant',
          messages: [{ role: 'user', content: 'Hi' }],
          max_tokens: 5,
        }),
      });
      return response.ok;
    } catch {
      return false;
    }
  }

  return { analyzeCode, getLiveHint, runCode, validateApiKey, MODELS };
})();
