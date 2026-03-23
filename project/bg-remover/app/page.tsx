'use client';

import { useState, useRef, useEffect } from 'react';
import Image from 'next/image';

export default function Home() {
  const [apiKey, setApiKey] = useState('');
  const [originalImage, setOriginalImage] = useState<string | null>(null);
  const [processedImage, setProcessedImage] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState('');
  const [history, setHistory] = useState<Array<{ id: number; original: string; processed: string; timestamp: number }>>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load API key and history from localStorage on mount
  useEffect(() => {
    const savedApiKey = localStorage.getItem('removeBgApiKey');
    if (savedApiKey) {
      setApiKey(savedApiKey);
    }

    const savedHistory = localStorage.getItem('removeBgHistory');
    if (savedHistory) {
      setHistory(JSON.parse(savedHistory));
    }
  }, []);

  // Save API key to localStorage when it changes
  const handleApiKeyChange = (value: string) => {
    setApiKey(value);
    localStorage.setItem('removeBgApiKey', value);
  };

  // Handle file upload
  const handleFileUpload = (file: File) => {
    if (!file.type.startsWith('image/')) {
      setError('请上传图片文件');
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      setOriginalImage(e.target?.result as string);
      setProcessedImage(null);
      setError('');
    };
    reader.readAsDataURL(file);
  };

  // Drag and drop handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      handleFileUpload(files[0]);
    }
  };

  // Process image with remove.bg API
  const processImage = async () => {
    if (!originalImage) {
      setError('请先上传图片');
      return;
    }

    if (!apiKey) {
      setError('请输入 Remove.bg API Key');
      return;
    }

    setIsProcessing(true);
    setError('');

    try {
      // Convert base64 to Blob
      const response = await fetch(originalImage);
      const blob = await response.blob();

      const formData = new FormData();
      formData.append('image_file', blob);
      formData.append('size', 'auto');

      const apiResponse = await fetch('https://api.remove.bg/v1.0/removebg', {
        method: 'POST',
        headers: {
          'X-Api-Key': apiKey,
        },
        body: formData,
      });

      if (!apiResponse.ok) {
        const errorData = await apiResponse.json();
        throw new Error(errorData.errors?.[0]?.title || '处理失败');
      }

      const resultBlob = await apiResponse.blob();
      const resultUrl = URL.createObjectURL(resultBlob);
      setProcessedImage(resultUrl);

      // Save to history
      const newHistoryItem = {
        id: Date.now(),
        original: originalImage,
        processed: resultUrl,
        timestamp: Date.now(),
      };

      const updatedHistory = [newHistoryItem, ...history].slice(0, 10);
      setHistory(updatedHistory);
      localStorage.setItem('removeBgHistory', JSON.stringify(updatedHistory));

    } catch (err) {
      setError(err instanceof Error ? err.message : '处理失败，请重试');
    } finally {
      setIsProcessing(false);
    }
  };

  // Download processed image
  const downloadImage = () => {
    if (!processedImage) return;

    const link = document.createElement('a');
    link.href = processedImage;
    link.download = 'background-removed.png';
    link.click();
  };

  // Reset upload
  const resetUpload = () => {
    setOriginalImage(null);
    setProcessedImage(null);
    setError('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-500 via-indigo-500 to-purple-600 p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl md:text-5xl font-bold text-white mb-2">
            🪄 图片去背景工具
          </h1>
          <p className="text-white/80 text-lg">
            Powered by Remove.bg API
          </p>
        </div>

        {/* API Key Input */}
        <div className="bg-white rounded-2xl shadow-xl p-4 md:p-6 mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Remove.bg API Key
          </label>
          <input
            type="password"
            value={apiKey}
            onChange={(e) => handleApiKeyChange(e.target.value)}
            placeholder="请输入你的 API Key"
            className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none"
          />
          <p className="text-xs text-gray-500 mt-2">
            💡 没有 API Key？去 <a href="https://www.remove.bg/api" target="_blank" rel="noopener noreferrer" className="text-purple-600 hover:underline">remove.bg</a> 免费获取
          </p>
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl mb-6">
            {error}
          </div>
        )}

        {/* Upload Area */}
        {!originalImage && (
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`bg-white rounded-2xl shadow-xl p-8 md:p-16 text-center cursor-pointer transition-all duration-200 border-2 border-dashed ${
              isDragging ? 'border-purple-500 bg-purple-50' : 'border-gray-300 hover:border-purple-400'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const files = Array.from(e.target.files || []);
                if (files.length > 0) {
                  handleFileUpload(files[0]);
                }
              }}
            />
            <div className="text-6xl mb-4">📷</div>
            <h3 className="text-xl font-semibold text-gray-800 mb-2">
              点击或拖拽上传图片
            </h3>
            <p className="text-gray-500">
              支持 JPG、PNG、WebP 格式
            </p>
          </div>
        )}

        {/* Image Comparison */}
        {originalImage && (
          <div className="bg-white rounded-2xl shadow-xl p-4 md:p-6 mb-6">
            <div className="grid md:grid-cols-2 gap-4 md:gap-6">
              {/* Original Image */}
              <div className="text-center">
                <h4 className="text-sm font-medium text-gray-600 mb-2">原图</h4>
                <div className="relative bg-gray-100 rounded-xl overflow-hidden aspect-square flex items-center justify-center">
                  <Image
                    src={originalImage}
                    alt="原图"
                    fill
                    className="object-contain"
                  />
                </div>
              </div>

              {/* Processed Image */}
              <div className="text-center">
                <h4 className="text-sm font-medium text-gray-600 mb-2">去背景后</h4>
                <div className="relative bg-gray-100 rounded-xl overflow-hidden aspect-square flex items-center justify-center"
                     style={{
                       backgroundImage: 'linear-gradient(45deg, #f0f0f0 25%, transparent 25%), linear-gradient(-45deg, #f0f0f0 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #f0f0f0 75%), linear-gradient(-45deg, transparent 75%, #f0f0f0 75%)',
                       backgroundSize: '20px 20px',
                       backgroundPosition: '0 0, 0 10px, 10px -10px, -10px 0px'
                     }}>
                  {processedImage ? (
                    <Image
                      src={processedImage}
                      alt="去背景后"
                      fill
                      className="object-contain"
                    />
                  ) : (
                    <div className="text-gray-400">
                      {isProcessing ? (
                        <div className="flex flex-col items-center">
                          <div className="animate-spin rounded-full h-12 w-12 border-4 border-purple-500 border-t-transparent mb-2"></div>
                          <span>处理中...</span>
                        </div>
                      ) : (
                        '点击"去除背景"按钮'
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap gap-3 mt-6 justify-center">
              {!processedImage && (
                <button
                  onClick={processImage}
                  disabled={isProcessing}
                  className="px-6 py-3 bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-medium rounded-xl hover:from-purple-700 hover:to-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 flex items-center gap-2"
                >
                  {isProcessing ? (
                    <>
                      <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
                      处理中...
                    </>
                  ) : (
                    <>🪄 去除背景</>
                  )}
                </button>
              )}

              {processedImage && (
                <button
                  onClick={downloadImage}
                  className="px-6 py-3 bg-green-600 text-white font-medium rounded-xl hover:bg-green-700 transition-all duration-200 flex items-center gap-2"
                >
                  📥 下载图片
                </button>
              )}

              <button
                onClick={resetUpload}
                className="px-6 py-3 bg-gray-200 text-gray-700 font-medium rounded-xl hover:bg-gray-300 transition-all duration-200 flex items-center gap-2"
              >
                🔄 重新上传
              </button>
            </div>
          </div>
        )}

        {/* History Section */}
        {history.length > 0 && (
          <div className="bg-white rounded-2xl shadow-xl p-4 md:p-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">📜 最近处理记录</h3>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
              {history.map((item) => (
                <div
                  key={item.id}
                  className="relative aspect-square rounded-lg overflow-hidden cursor-pointer group"
                  onClick={() => {
                    setOriginalImage(item.original);
                    setProcessedImage(item.processed);
                  }}
                >
                  <Image
                    src={item.processed}
                    alt="历史记录"
                    fill
                    className="object-cover"
                  />
                  <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <span className="text-white text-sm">查看</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
