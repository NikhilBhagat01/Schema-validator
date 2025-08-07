'use client';

import { useState } from 'react';
import Ajv from 'ajv';

const ajv = new Ajv({ allErrors: true });

export default function JsonLdValidator() {
  const [htmlInput, setHtmlInput] = useState('');
  const [jsonLds, setJsonLds] = useState([]);
  const [errors, setErrors] = useState([]);

  const handleValidate = () => {
    const parser = new DOMParser();
    const doc = parser.parseFromString(htmlInput, 'text/html');

    const scripts = Array.from(doc.querySelectorAll('script[type="application/ld+json"]'));
    const results = [];
    const errorResults = [];

    scripts.forEach((script, i) => {
      try {
        const json = JSON.parse(script.textContent);
        const validate = ajv.compile({ type: 'object' }); // Replace with real schema.org schema
        const valid = validate(json);

        results.push(json);

        if (!valid) {
          errorResults.push({
            index: i,
            errors: validate.errors,
          });
        }
      } catch (e) {
        errorResults.push({
          index: i,
          errors: [{ message: 'Invalid JSON' }],
        });
      }
    });

    setJsonLds(results);
    setErrors(errorResults);
  };

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold mb-4">JSON-LD Schema Validator</h1>

      <textarea
        className="w-full h-64 p-4 border border-gray-300 rounded mb-4 font-mono"
        placeholder="Paste your HTML with <script type='application/ld+json'>..."
        value={htmlInput}
        onChange={(e) => setHtmlInput(e.target.value)}
      />

      <button className="bg-blue-600 text-white px-4 py-2 rounded" onClick={handleValidate}>
        Validate
      </button>

      <div className="mt-6">
        {jsonLds.map((json, index) => (
          <div key={index} className="mb-6">
            <h2 className="text-lg font-semibold">Schema #{index + 1}</h2>
            <pre className="bg-gray-100 p-4 rounded overflow-x-auto text-sm">
              {JSON.stringify(json, null, 2)}
            </pre>

            {errors.find((e) => e.index === index) && (
              <div className="bg-red-100 text-red-800 p-4 mt-2 rounded">
                <strong>Errors:</strong>
                <ul className="list-disc ml-6">
                  {errors
                    .find((e) => e.index === index)
                    .errors.map((err, i) => (
                      <li key={i}>{err.message}</li>
                    ))}
                </ul>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
