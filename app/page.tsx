'use client';

import { useState, useRef, useCallback } from 'react';

export default function Home() {
  const [apiKey, setApiKey] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('removebg-api-key') || '';
    }
    return '';
  });
  const [originalImage, setOriginalImage] = useState<string | null>(null);
  const [processedImage, setProcessedImage] = useState<Blob | null>(null);
  const [processedImageUrl, setProcessedImageUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentFile, setCurrentFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleApiKeyChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const key = e.target.value;
    setApiKey(key);
    localStorage.setItem('removebg-api-key', key);
  };

  const processFile = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) {
      setError('请上传图片文件');
      return;
    }
    setCurrentFile(file);
    setError(null);
    
    const reader = new FileReader();
    reader.onload = (event) => {
      setOriginalImage(event.target?.result as string);
      setProcessedImage(null);
      setProcessedImageUrl(null);
    };
    reader.readAsDataURL(file);
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
  };

  const handleRemoveBackground = async () => {
    if (!apiKey) {
      setError('请先输入 Remove.bg API Key');
      return;
    }
    if (!currentFile) {
      setError('请先上传图片');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append('image_file', currentFile);
      formData.append('size', 'full');

      const apiResponse = await fetch('https://api.remove.bg/v1.0/removebg', {
        method: 'POST',
        headers: {
          'X-Api-Key': apiKey,
        },
        body: formData,
      });

      if (!apiResponse.ok) {
        const errorData = await apiResponse.json();
        throw new Error(errorData.errors?.[0]?.title || 'API 请求失败');
      }

      const resultBlob = await apiResponse.blob();
      setProcessedImage(resultBlob);
      setProcessedImageUrl(URL.createObjectURL(resultBlob));
    } catch (err) {
      setError(err instanceof Error ? err.message : '处理失败');
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = () => {
    if (processedImageUrl) {
      const a = document.createElement('a');
      a.href = processedImageUrl;
      a.download = 'background-removed.png';
      a.click();
    }
  };

  const handleReset = () => {
    setOriginalImage(null);
    setProcessedImage(null);
    setProcessedImageUrl(null);
    setCurrentFile(null);
    setError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-500 via-indigo-500 to-pink-500 p-4">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-white mb-2">🪄 图片去背景工具</h1>
          <p className="text-white/80">Powered by Remove.bg API</p>
        </div>

        <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 mb-6">
          <label className="block text-white font-medium mb-2">Remove.bg API Key</label>
          <input
            type="password"
            value={apiKey}
            onChange={handleApiKeyChange}
            placeholder="输入你的 API Key"
            className="w-full px-4 py-3 rounded-xl bg-white/20 border border-white/30 text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-white/50"
          />
          <p className="text-white/60 text-sm mt-2">
            API Key 会保存在本地，不会上传到服务器
          </p>
        </div>

        {error && (
          <div className="bg-red-500/20 border border-red-500/50 rounded-xl p-4 mb-6 text-white">
            ❌ {error}
          </div>
        )}

        {!originalImage ? (
          <div
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            className="bg-white/10 backdrop-blur-lg rounded-2xl p-12 text-center border-2 border-dashed border-white/30 hover:bg-white/20 transition-colors"
          >
            <label className="cursor-pointer block">
              <div className="text-6xl mb-4">📷</div>
              <p className="text-white text-xl font-medium mb-2">点击或拖拽上传图片</p>
              <p className="text-white/60">支持 JPG、PNG、WebP 格式</p>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
          </div>
        ) : (
          <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              <div>
                <h3 className="text-white font-medium mb-3 text-center">原图</h3>
                <div className="bg-white/5 rounded-xl overflow-hidden aspect-video flex items-center justify-center">
                  <img src={originalImage} alt="原图" className="max-w-full max-h-full object-contain" />
                </div>
              </div>
              <div>
                <h3 className="text-white font-medium mb-3 text-center">去背景后</h3>
                <div className="bg-white/5 rounded-xl overflow-hidden aspect-video flex items-center justify-center bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIyMCIgaGVpZ2h0PSIyMCI+PGcgZmlsbD0iI2NjYyI+PHJlY3Qgd2lkdGg9IjEwIiBoZWlnaHQ9IjEwIi8+PHJlY3QgeD0iMTAiIHk9IjEwIiB3aWR0aD0iMTAiIGhlaWdodD0iMTAiLz48L2c+PC9zdmc+')]">
                  {processedImageUrl ? (
                    <img src={processedImageUrl} alt="去背景后" className="max-w-full max-h-full object-contain" />
                  ) : loading ? (
                    <div className="text-white">
                      <div className="animate-spin text-4xl mb-2">⏳</div>
                      <p>处理中...</p>
                    </div>
                  ) : (
                    <div className="text-white/50">等待处理</div>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 justify-center">
              {!processedImageUrl ? (
                <button
                  onClick={handleRemoveBackground}
                  disabled={loading}
                  className="px-8 py-3 bg-white text-purple-600 font-semibold rounded-xl hover:bg-white/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? '处理中...' : '✨ 去除背景'}
                </button>
              ) : (
                <>
                  <button
                    onClick={handleDownload}
                    className="px-8 py-3 bg-green-500 text-white font-semibold rounded-xl hover:bg-green-600 transition-colors"
                  >
                    📥 下载图片
                  </button>
                  <button
                    onClick={handleReset}
                    className="px-8 py-3 bg-white/20 text-white font-semibold rounded-xl hover:bg-white/30 transition-colors"
                  >
                    🔄 重新上传
                  </button>
                </>
              )}
            </div>
          </div>
        )}

        <div className="mt-8 text-center text-white/60 text-sm">
          <p>💡 提示：免费额度每月 50 张图片</p>
        </div>
      </div>
    </div>
  );
}
