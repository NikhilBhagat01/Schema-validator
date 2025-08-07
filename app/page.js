'use client';

import { useState } from 'react';
import Ajv from 'ajv';
import addFormats from 'ajv-formats';

// Initialize AJV
const ajv = new Ajv({ allErrors: true, strict: false });
addFormats(ajv);

// Generic Schema.org-friendly JSON-LD validator
const schemaOrgSchema = {
  type: 'object',
  properties: {
    '@context': { type: 'string' },
    '@type': { type: 'string' },
  },
  required: ['@context', '@type'],
  additionalProperties: true, // allow any other schema.org props
};

export default function JsonLdValidator() {
  const [htmlInput, setHtmlInput] = useState('');
  const [results, setResults] = useState([]);

  const handleValidate = () => {
    const parser = new DOMParser();
    const doc = parser.parseFromString(htmlInput, 'text/html');

    const scripts = Array.from(doc.querySelectorAll('script[type="application/ld+json"]'));

    const newResults = scripts.map((script, i) => {
      try {
        const json = JSON.parse(script.textContent);

        // Validate each top-level object (handles @graph arrays too)
        const jsonObjects = Array.isArray(json['@graph']) ? json['@graph'] : [json];

        const allValidations = jsonObjects.map((obj) => {
          const validate = ajv.compile(schemaOrgSchema);
          const valid = validate(obj);
          return {
            json: obj,
            valid,
            errors: validate.errors || [],
          };
        });

        return {
          index: i,
          blocks: allValidations,
        };
      } catch (e) {
        return {
          index: i,
          blocks: [
            {
              json: null,
              valid: false,
              errors: [{ message: 'Invalid JSON: ' + e.message }],
            },
          ],
        };
      }
    });

    setResults(newResults);
  };

  return (
    <div className="p-6 max-w-5xl mx-auto font-sans">
      <h1 className="text-2xl font-bold mb-4">JSON-LD Schema Validator</h1>

      <textarea
        className="w-full h-64 p-4 border border-gray-400 rounded mb-4 font-mono"
        placeholder="Paste full HTML containing <script type='application/ld+json'>..."
        value={htmlInput}
        onChange={(e) => setHtmlInput(e.target.value)}
      />

      <button
        className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
        onClick={handleValidate}
      >
        Validate JSON-LD
      </button>

      <div className="mt-6 space-y-6">
        {results.length === 0 && <p className="text-gray-500">No schemas validated yet.</p>}

        {results.map((res) => (
          <div key={res.index} className="border border-gray-300 rounded p-4 bg-gray-50">
            <h2 className="text-lg font-semibold mb-2">Script #{res.index + 1}</h2>

            {res.blocks.map((block, bIndex) => (
              <div key={bIndex} className="mb-6">
                {block.json ? (
                  <pre className="bg-white border p-3 rounded text-sm overflow-x-auto">
                    {JSON.stringify(block.json, null, 2)}
                  </pre>
                ) : (
                  <p className="text-red-600 font-mono">⚠️ Failed to parse JSON</p>
                )}

                {block.valid ? (
                  <p className="text-green-600 font-semibold mt-2">✅ Valid Schema</p>
                ) : (
                  <div className="mt-3">
                    <p className="text-red-600 font-semibold mb-1">❌ Errors:</p>
                    <ul className="list-disc ml-6 text-red-700 text-sm">
                      {block.errors.map((err, i) => (
                        <li key={i}>
                          {err.message}
                          {err.instancePath && ` at ${err.instancePath}`}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
