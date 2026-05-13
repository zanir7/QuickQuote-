import React, { useState } from 'react';
import { Upload, Loader, CheckCircle, AlertCircle } from 'lucide-react';

export default function SimpleFurnitureAssessment() {
  const [image, setImage] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      const base64Image = event.target?.result?.split(',')[1];
      if (!base64Image) return;

      setImage(event.target?.result);
      setLoading(true);
      setError(null);
      setAnalysis(null);

      try {
        const response = await fetch('https://api.groq.com/v1/messages', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${process.env.REACT_APP_GROQ_API_KEY}`,
          },
          body: JSON.stringify({
            model: 'llama-2-90b-chat',
            max_tokens: 500,
            messages: [
              {
                role: 'user',
                content: `You are a furniture repair assistant for Abeve Upholstery. Analyze this furniture photo and give a SHORT, CONVERSATIONAL damage summary focused only on what impacts repair cost.

Format as JSON with exactly this structure (no markdown, just JSON):
{
  "furnitureType": "chair/couch/ottoman/etc",
  "damageFound": ["list of damage in plain language", "e.g. 2-inch tear on left arm", "worn seam at back", "compression in cushion center"],
  "estimatedScope": "quick_stitch (under 1 hour) / medium_repair (1-3 hours) / major_work (3+ hours)",
  "materialsNeeded": ["thread", "padding if cushion work", "possibly new zipper", "etc"],
  "repairType": "small patch / seam work / cushion restuffing / reupholstery / combination",
  "condition": "good/fair/poor based on overall wear"
}

Focus ONLY on visible damage that affects the actual repair cost. Be specific about sizes and locations. No fluff.`,
                image: base64Image,
              },
            ],
          }),
        });

        const data = await response.json();

        if (data.error) {
          setError(`API Error: ${data.error.message}`);
          setLoading(false);
          return;
        }

        const textContent = data.content?.find((block) => block.type === 'text')?.text;
        if (textContent) {
          try {
            const parsed = JSON.parse(textContent);
            setAnalysis(parsed);
          } catch {
            setError('Failed to parse analysis. Try another photo.');
          }
        }
      } catch (err) {
        setError(`Error: ${err instanceof Error ? err.message : 'Unknown error occurred'}`);
      } finally {
        setLoading(false);
      }
    };

    reader.readAsDataURL(file);
  };

  const getScopeColor = (scope) => {
    switch (scope) {
      case 'quick_stitch':
        return 'bg-green-100 text-green-800 border-green-300';
      case 'medium_repair':
        return 'bg-amber-100 text-amber-800 border-amber-300';
      case 'major_work':
        return 'bg-red-100 text-red-800 border-red-300';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getScopeLabel = (scope) => {
    switch (scope) {
      case 'quick_stitch':
        return '< 1 hour';
      case 'medium_repair':
        return '1-3 hours';
      case 'major_work':
        return '3+ hours';
      default:
        return 'TBD';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 p-6">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-white mb-2">Furniture Damage Assessment</h1>
          <p className="text-gray-300 text-sm">Abeve Upholstery • Quick damage summary</p>
        </div>

        {/* Upload */}
        <div className="bg-white rounded-lg shadow-lg p-8 mb-6">
          <div className="border-2 border-dashed border-gray-300 rounded-lg p-12 text-center hover:border-blue-400 transition-colors">
            <input
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              disabled={loading}
              className="hidden"
              id="imageInput"
            />
            <label htmlFor="imageInput" className="cursor-pointer block">
              <Upload className="w-12 h-12 mx-auto text-gray-400 mb-4" />
              <p className="text-gray-700 font-medium mb-2">Upload Furniture Photo</p>
              <p className="text-gray-500 text-sm">JPG or PNG</p>
            </label>
          </div>

          {loading && (
            <div className="mt-6 flex items-center justify-center gap-3">
              <Loader className="w-5 h-5 animate-spin text-blue-600" />
              <p className="text-gray-600 font-medium">Analyzing damage...</p>
            </div>
          )}

          {error && (
            <div className="mt-6 bg-red-50 border border-red-300 rounded-lg p-4">
              <div className="flex gap-3">
                <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-red-900">Error</p>
                  <p className="text-red-700 text-sm">{error}</p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Preview */}
        {image && (
          <div className="bg-white rounded-lg shadow-lg p-4 mb-6">
            <img src={image} alt="Furniture" className="w-full rounded-lg max-h-72 object-cover" />
          </div>
        )}

        {/* Results */}
        {analysis && (
          <div className="space-y-4">
            {/* Furniture Type */}
            <div className="bg-white rounded-lg shadow p-4">
              <p className="text-gray-600 text-sm font-medium">Furniture</p>
              <p className="text-gray-900 font-bold text-lg capitalize">{analysis.furnitureType}</p>
            </div>

            {/* Damage Summary */}
            <div className="bg-white rounded-lg shadow p-4">
              <p className="text-gray-600 text-sm font-medium mb-2">Damage Found</p>
              <ul className="space-y-1">
                {analysis.damageFound.map((damage, idx) => (
                  <li key={idx} className="text-gray-800">• {damage}</li>
                ))}
              </ul>
            </div>

            {/* Scope & Time */}
            <div className="grid grid-cols-2 gap-4">
              <div className={`rounded-lg shadow p-4 border ${getScopeColor(analysis.estimatedScope)}`}>
                <p className="text-sm font-medium opacity-75 mb-1">Repair Scope</p>
                <p className="font-bold text-lg">{analysis.estimatedScope.replace(/_/g, ' ')}</p>
              </div>
              <div className="bg-white rounded-lg shadow p-4">
                <p className="text-gray-600 text-sm font-medium mb-1">Est. Time</p>
                <p className="font-bold text-lg text-gray-900">{getScopeLabel(analysis.estimatedScope)}</p>
              </div>
            </div>

            {/* Repair Type */}
            <div className="bg-blue-50 rounded-lg shadow p-4 border border-blue-200">
              <p className="text-gray-600 text-sm font-medium mb-1">Repair Type</p>
              <p className="text-gray-900 capitalize">{analysis.repairType.replace(/_/g, ' ')}</p>
            </div>

            {/* Materials */}
            <div className="bg-white rounded-lg shadow p-4">
              <p className="text-gray-600 text-sm font-medium mb-2">Materials Needed</p>
              <div className="flex flex-wrap gap-2">
                {analysis.materialsNeeded.map((material, idx) => (
                  <span key={idx} className="bg-gray-100 text-gray-800 px-3 py-1 rounded-full text-sm">
                    {material}
                  </span>
                ))}
              </div>
            </div>

            {/* Condition */}
            <div className="bg-white rounded-lg shadow p-4">
              <p className="text-gray-600 text-sm font-medium mb-1">Overall Condition</p>
              <p className="text-gray-900 capitalize font-medium">{analysis.condition}</p>
            </div>

            {/* Ready for Manji */}
            <div className="bg-gradient-to-r from-green-50 to-emerald-50 border border-green-300 rounded-lg p-4">
              <div className="flex gap-3">
                <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                <div className="text-sm">
                  <p className="font-bold text-gray-900">Ready for Manji</p>
                  <p className="text-gray-700">Review damage, confirm scope, and quote the repair.</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="mt-8 text-center text-gray-400 text-xs">
          <p>Powered by Groq API • Free • No cost to you</p>
        </div>
      </div>
    </div>
  );
}
