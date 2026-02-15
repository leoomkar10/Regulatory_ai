import { useState } from "react";
import { Upload, Send, FileText, Bot, User, AlertCircle, CheckCircle2, Users, Tag } from "lucide-react";

function App() {
  const [file, setFile] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      setFile(selectedFile);
      setError("");
      
      setMessages(prev => [...prev, {
        type: 'user',
        content: `Uploaded: ${selectedFile.name}`,
        timestamp: new Date().toLocaleTimeString(),
        isFile: true
      }]);
    }
  };

  const parseAnalysis = (text) => {
    const sections = {
      summary: '',
      issues: [],
      category: '',
      actions: [],
      risk: '',
      teams: ''
    };

    // Split by sections
    const summaryMatch = text.match(/SUMMARY:?\s*([\s\S]*?)(?=KEY ISSUES:|CATEGORY:|ACTIONS:|RISK:|TEAMS:|$)/i);
    const issuesMatch = text.match(/KEY ISSUES:?\s*([\s\S]*?)(?=CATEGORY:|ACTIONS:|RISK:|TEAMS:|$)/i);
    const categoryMatch = text.match(/CATEGORY:?\s*([\s\S]*?)(?=ACTIONS:|RISK:|TEAMS:|$)/i);
    const actionsMatch = text.match(/ACTIONS:?\s*([\s\S]*?)(?=RISK:|TEAMS:|$)/i);
    const riskMatch = text.match(/RISK:?\s*([\s\S]*?)(?=TEAMS:|$)/i);
    const teamsMatch = text.match(/TEAMS:?\s*([\s\S]*?)$/i);

    // Parse Summary
    if (summaryMatch) {
      sections.summary = summaryMatch[1].trim().replace(/\n+/g, ' ');
    }

    // Parse Issues (look for bullet points or dashes)
    if (issuesMatch) {
      const issuesText = issuesMatch[1];
      const issueLines = issuesText.split('\n')
        .map(line => line.trim())
        .filter(line => line.startsWith('-') || line.startsWith('•') || line.startsWith('*'))
        .map(line => line.replace(/^[-•*]\s*/, '').trim())
        .filter(line => line.length > 0);
      
      sections.issues = issueLines.length > 0 ? issueLines : ['Analysis in progress...'];
    }

    // Parse Category
    if (categoryMatch) {
      sections.category = categoryMatch[1].trim().split('\n')[0].replace(/[\[\]]/g, '');
    }

    // Parse Actions (look for numbered items)
    if (actionsMatch) {
      const actionsText = actionsMatch[1];
      const actionLines = actionsText.split('\n')
        .map(line => line.trim())
        .filter(line => /^\d+\./.test(line))
        .map(line => line.replace(/^\d+\.\s*/, '').trim())
        .filter(line => line.length > 0);
      
      sections.actions = actionLines.length > 0 ? actionLines : ['Pending analysis...'];
    }

    // Parse Risk
    if (riskMatch) {
      sections.risk = riskMatch[1].trim().split('\n')[0].replace(/[\[\]]/g, '');
    }

    // Parse Teams
    if (teamsMatch) {
      sections.teams = teamsMatch[1].trim().split('\n')[0].replace(/[\[\]]/g, '');
    }

    return sections;
  };

  const handleAnalyze = async () => {
    if (!file) {
      setError("Please upload a PDF file first.");
      return;
    }

    setLoading(true);
    setError("");

    const formData = new FormData();
    formData.append("file", file);

    try {
      const response = await fetch("http://localhost:5000/analyze", {
        method: "POST",
        body: formData,
      });
      const data = await response.json();

      if (data.success) {
        setMessages(prev => [...prev, {
          type: 'assistant',
          content: data.result,
          timestamp: new Date().toLocaleTimeString(),
          parsed: parseAnalysis(data.result)
        }]);
      } else {
        setError(data.error);
      }
    } catch (err) {
      const errorMsg = "Server error. Please try again.";
      setError(errorMsg);
    }

    setLoading(false);
  };

  const handleReset = () => {
    setFile(null);
    setMessages([]);
    setError("");
  };

  const getRiskColor = (risk) => {
    const riskLower = risk?.toLowerCase() || '';
    if (riskLower.includes('high')) return { bg: 'bg-red-50', border: 'border-red-200', text: 'text-red-700' };
    if (riskLower.includes('medium')) return { bg: 'bg-orange-50', border: 'border-orange-200', text: 'text-orange-700' };
    if (riskLower.includes('low')) return { bg: 'bg-green-50', border: 'border-green-200', text: 'text-green-700' };
    return { bg: 'bg-gray-50', border: 'border-gray-200', text: 'text-gray-700' };
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex">
      {/* Left Sidebar */}
      <div className="w-80 bg-white border-r border-gray-200 p-6 flex flex-col">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-800 mb-2">
            AI Regulatory Analyzer
          </h1>
          <p className="text-sm text-gray-500">
            Quick analysis of deficiency letters
          </p>
        </div>

        <div className="flex-1">
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-3">
              Upload Document
            </label>
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-blue-400 transition-colors cursor-pointer bg-gray-50">
              <input
                type="file"
                accept="application/pdf"
                onChange={handleFileChange}
                className="hidden"
                id="file-upload"
              />
              <label htmlFor="file-upload" className="cursor-pointer">
                <Upload className="mx-auto h-12 w-12 text-gray-400 mb-3" />
                <p className="text-sm text-gray-600 mb-1">
                  Click to upload
                </p>
                <p className="text-xs text-gray-400">PDF only</p>
              </label>
            </div>

            {file && (
              <div className="mt-4 p-3 bg-blue-50 rounded-lg flex items-center">
                <FileText className="h-5 w-5 text-blue-600 mr-2 flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-800 truncate">
                    {file.name}
                  </p>
                  <p className="text-xs text-gray-500">
                    {(file.size / 1024).toFixed(1)} KB
                  </p>
                </div>
              </div>
            )}
          </div>

          <button
            onClick={handleAnalyze}
            disabled={!file || loading}
            className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white py-3 rounded-lg font-medium transition flex items-center justify-center gap-2"
          >
            <Send className="h-4 w-4" />
            {loading ? "Analyzing..." : "Analyze"}
          </button>

          {messages.length > 0 && (
            <button
              onClick={handleReset}
              className="w-full mt-3 bg-gray-100 hover:bg-gray-200 text-gray-700 py-2 rounded-lg font-medium transition text-sm"
            >
              New Analysis
            </button>
          )}

          {error && (
            <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-sm text-red-600">{error}</p>
            </div>
          )}
        </div>
      </div>

      {/* Right Side - Results */}
      <div className="flex-1 flex flex-col">
        <div className="bg-white border-b border-gray-200 px-6 py-4">
          <h2 className="text-lg font-semibold text-gray-800">Analysis Results</h2>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {messages.length === 0 ? (
            <div className="h-full flex items-center justify-center">
              <div className="text-center">
                <Bot className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-600 mb-2">
                  No analysis yet
                </h3>
                <p className="text-sm text-gray-400">
                  Upload a PDF to get started
                </p>
              </div>
            </div>
          ) : (
            <div className="max-w-5xl mx-auto space-y-6">
              {messages.map((message, index) => (
                <div key={index}>
                  {message.type === 'user' ? (
                    <div className="flex justify-end mb-4">
                      <div className="flex gap-3 items-center">
                        <div className="bg-blue-100 rounded-lg px-4 py-2 flex items-center gap-2">
                          <FileText className="h-4 w-4 text-blue-600" />
                          <span className="text-sm font-medium text-gray-800">
                            {message.content}
                          </span>
                        </div>
                        <div className="h-8 w-8 rounded-full bg-blue-600 flex items-center justify-center flex-shrink-0">
                          <User className="h-5 w-5 text-white" />
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                      {/* Summary Section */}
                      <div className="bg-gradient-to-r from-purple-50 to-blue-50 p-6 border-b border-gray-200">
                        <div className="flex items-start gap-3">
                          <Bot className="h-6 w-6 text-purple-600 flex-shrink-0 mt-1" />
                          <div>
                            <h3 className="text-lg font-semibold text-gray-800 mb-2">Summary</h3>
                            <p className="text-gray-700 leading-relaxed text-base">
                              {message.parsed?.summary || 'Analyzing document...'}
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="p-6 space-y-6">
                        {/* Key Issues */}
                        <div className="bg-amber-50 rounded-lg p-5 border border-amber-200">
                          <div className="flex items-center gap-2 mb-4">
                            <AlertCircle className="h-5 w-5 text-amber-600" />
                            <h4 className="font-semibold text-gray-800">Key Issues Found</h4>
                          </div>
                          <div className="space-y-2">
                            {message.parsed?.issues && message.parsed.issues.length > 0 ? (
                              message.parsed.issues.map((issue, i) => (
                                <div key={i} className="flex items-start gap-3 bg-white rounded p-3">
                                  <span className="text-amber-600 font-bold flex-shrink-0 mt-0.5">•</span>
                                  <p className="text-gray-700 text-sm leading-relaxed">{issue}</p>
                                </div>
                              ))
                            ) : (
                              <p className="text-amber-700 text-sm italic">No specific issues detected</p>
                            )}
                          </div>
                        </div>

                        {/* Required Actions */}
                        <div className="bg-green-50 rounded-lg p-5 border border-green-200">
                          <div className="flex items-center gap-2 mb-4">
                            <CheckCircle2 className="h-5 w-5 text-green-600" />
                            <h4 className="font-semibold text-gray-800">Required Actions</h4>
                          </div>
                          <div className="space-y-2">
                            {message.parsed?.actions && message.parsed.actions.length > 0 ? (
                              message.parsed.actions.map((action, i) => (
                                <div key={i} className="flex items-start gap-3 bg-white rounded p-3">
                                  <span className="text-green-600 font-bold flex-shrink-0">{i + 1}.</span>
                                  <p className="text-gray-700 text-sm leading-relaxed">{action}</p>
                                </div>
                              ))
                            ) : (
                              <p className="text-green-700 text-sm italic">No actions specified</p>
                            )}
                          </div>
                        </div>

                        {/* Bottom Tags */}
                        <div className="flex flex-wrap gap-3 pt-4 border-t border-gray-200">
                          {message.parsed?.category && (
                            <div className="bg-blue-50 rounded-lg px-4 py-2.5 border border-blue-200 flex items-center gap-2">
                              <Tag className="h-4 w-4 text-blue-600" />
                              <div>
                                <span className="text-xs font-medium text-blue-600 block">Category</span>
                                <span className="text-sm font-semibold text-gray-800">
                                  {message.parsed.category}
                                </span>
                              </div>
                            </div>
                          )}

                          {message.parsed?.risk && (
                            <div className={`rounded-lg px-4 py-2.5 border flex items-center gap-2 ${getRiskColor(message.parsed.risk).bg} ${getRiskColor(message.parsed.risk).border}`}>
                              <AlertCircle className={`h-4 w-4 ${getRiskColor(message.parsed.risk).text}`} />
                              <div>
                                <span className="text-xs font-medium text-gray-600 block">Risk Level</span>
                                <span className={`text-sm font-semibold ${getRiskColor(message.parsed.risk).text}`}>
                                  {message.parsed.risk}
                                </span>
                              </div>
                            </div>
                          )}

                          {message.parsed?.teams && (
                            <div className="bg-purple-50 rounded-lg px-4 py-2.5 border border-purple-200 flex items-center gap-2">
                              <Users className="h-4 w-4 text-purple-600" />
                              <div>
                                <span className="text-xs font-medium text-purple-600 block">Teams Needed</span>
                                <span className="text-sm font-semibold text-gray-800">
                                  {message.parsed.teams}
                                </span>
                              </div>
                            </div>
                          )}
                        </div>

                        <div className="pt-3 border-t border-gray-100">
                          <span className="text-xs text-gray-400">{message.timestamp}</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ))}

              {loading && (
                <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                  <div className="flex items-center gap-3">
                    <Bot className="h-6 w-6 text-purple-600" />
                    <span className="text-gray-600">Analyzing your document</span>
                    <div className="flex gap-1">
                      <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce"></div>
                      <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                      <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default App;