"use client";
import React, { useState, useEffect } from 'react';
import { analyzeProject } from '../lib/gemini'; 
import { jsPDF } from "jspdf";

export default function SourcedAIUltimate() {
  const [projectData, setProjectData] = useState("");
  const [image, setImage] = useState<{ base64: string; type: string } | null>(null);
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState<any[]>([]);
  const [expandedCard, setExpandedCard] = useState<number | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem('sourced_history');
    if (saved) setHistory(JSON.parse(saved));
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = (reader.result as string).split(',')[1];
        setImage({ base64: base64String, type: file.type });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAnalyze = async () => {
    setLoading(true);
    try {
      const prompt = `Analyze this project canvas. Return ONLY a JSON object:
      {
        "score": 85,
        "status": "Green",
        "summary": "Short 2-sentence health summary.",
        "sections": [
          { "name": "Objectives", "status": "Green", "feedback": "Advice", "deep_dive": "3 action steps" },
          { "name": "Risks", "status": "Yellow", "feedback": "Advice", "deep_dive": "3 action steps" }
        ]
      }`;
      const rawData = await analyzeProject(prompt, image?.base64, image?.type);
      const cleanJson = rawData.replace(/```json|```/g, "").trim();
      const parsed = JSON.parse(cleanJson);
      setResult(parsed);
      const newHistory = [{ ...parsed, date: new Date().toLocaleDateString() }, ...history].slice(0, 5);
      setHistory(newHistory);
      localStorage.setItem('sourced_history', JSON.stringify(newHistory));
    } catch (e) { 
      alert("Analysis failed. Try a clearer image."); 
    }
    setLoading(false);
  };

  const downloadBlankTemplate = () => {
    const doc = new jsPDF({ orientation: 'landscape' });
    doc.text("Project Canvas Template", 20, 20);
    doc.rect(20, 30, 80, 150); doc.rect(100, 30, 80, 150); doc.rect(180, 30, 80, 150);
    doc.save("Canvas.pdf");
  };

  return (
    <div style={{ display: 'flex', minHeight: '100vh', backgroundColor: '#f0f2f5', fontFamily: 'sans-serif' }}>
      <div style={{ width: '260px', backgroundColor: '#1e293b', color: 'white', padding: '20px' }}>
        <h2 style={{ fontSize: '1.1rem', marginBottom: '20px' }}>Recent Scans</h2>
        {history.map((item, i) => (
          <div key={i} onClick={() => setResult(item)} style={{ padding: '12px', backgroundColor: '#334155', borderRadius: '8px', marginBottom: '10px', cursor: 'pointer' }}>
            <strong>{item.date}</strong> — {item.score}%
          </div>
        ))}
        <button onClick={downloadBlankTemplate} style={{ width: '100%', marginTop: '20px', padding: '10px', backgroundColor: '#10b981', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer' }}>
          Get Template
        </button>
      </div>

      <div style={{ flex: 1, padding: '40px', overflowY: 'auto' }}>
        <header style={{ marginBottom: '30px' }}>
          <h1>Sourced AI</h1>
          <p style={{ color: '#64748b' }}>Project Canvas Insights</p>
        </header>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '20px' }}>
          <div style={{ background: 'white', padding: '20px', borderRadius: '12px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
            <h3>Upload Image</h3>
            <input type="file" onChange={handleFileChange} />
          </div>
          <div style={{ background: 'white', padding: '20px', borderRadius: '12px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
            <h3>Notes</h3>
            <textarea value={projectData} onChange={e => setProjectData(e.target.value)} style={{ width: '100%', height: '40px' }} />
          </div>
        </div>

        <button onClick={handleAnalyze} disabled={loading} style={{ width: '100%', padding: '15px', backgroundColor: '#2563eb', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}>
          {loading ? "AI is working..." : "Run Full Analysis"}
        </button>

        {result && (
          <div style={{ marginTop: '30px' }}>
            <div style={{ background: 'white', padding: '25px', borderRadius: '12px', borderLeft: '8px solid #2563eb', marginBottom: '20px' }}>
               <h2 style={{ margin: 0 }}>Score: {result.score}/100</h2>
               <p style={{ color: '#475569' }}>{result.summary}</p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px' }}>
              {result.sections.map((s: any, i: number) => (
                <div key={i} onClick={() => setExpandedCard(expandedCard === i ? null : i)} style={{ background: 'white', padding: '20px', borderRadius: '12px', borderTop: `5px solid ${s.status === 'Green' ? '#10b981' : '#f59e0b'}`, cursor: 'pointer' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                    <strong>{s.name}</strong>
                    <span style={{ color: s.status === 'Green' ? '#10b981' : '#f59e0b' }}>● {s.status}</span>
                  </div>
                  <p style={{ fontSize: '0.9rem', color: '#64748b', margin: 0 }}>{s.feedback}</p>
                  {expandedCard === i && (
                    <div style={{ marginTop: '15px', paddingTop: '15px', borderTop: '1px solid #eee', fontSize: '0.85rem' }}>
                      <strong>Deep Dive:</strong> <p>{s.deep_dive}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}