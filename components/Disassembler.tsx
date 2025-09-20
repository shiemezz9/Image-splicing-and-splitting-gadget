import React, { useState } from 'react';
import Spinner from './Spinner';
import { ScissorsIcon } from './icons/ScissorsIcon';
import { DownloadIcon } from './icons/DownloadIcon';
import { UploadIcon } from './icons/UploadIcon';

const Disassembler: React.FC = () => {
  const [stitchedImageFile, setStitchedImageFile] = useState<File | null>(null);
  const [configFile, setConfigFile] = useState<File | null>(null);
  const [disassembledImages, setDisassembledImages] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const handleImageFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    setDisassembledImages([]);
    const file = event.target.files?.[0];
    if (file) setStitchedImageFile(file);
  };
  
  const handleConfigFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    setDisassembledImages([]);
    const file = event.target.files?.[0];
    if (file) setConfigFile(file);
  };

  const disassembleImage = async () => {
    if (!stitchedImageFile || !configFile) {
      setError("Please select both an image and a config file.");
      return;
    }
    
    setIsLoading(true);
    setError(null);
    setDisassembledImages([]);

    let tempImageUrl: string | null = null;
    try {
      const configPromise = new Promise<any>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => {
          try {
            const text = e.target?.result as string;
            resolve(JSON.parse(text));
          } catch (jsonError) {
            reject(new Error("Invalid JSON in config file."));
          }
        };
        reader.onerror = () => reject(new Error("Could not read the config file."));
        reader.readAsText(configFile);
      });
      
      const imageLoadPromise = new Promise<HTMLImageElement>((resolve, reject) => {
        tempImageUrl = URL.createObjectURL(stitchedImageFile);
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error("Could not load the image file."));
        img.src = tempImageUrl;
      });

      const [metadata, sourceImage] = await Promise.all([configPromise, imageLoadPromise]);
      
      const slicedImages: string[] = [];
      if (typeof metadata === 'object' && metadata !== null && metadata.type === 'matrix') {
        const { cols, cellWidth, cellHeight, images } = metadata;
        for (let i = 0; i < images.length; i++) {
          const { w: originalWidth, h: originalHeight } = images[i];
          
          const rowIndex = Math.floor(i / cols);
          const colIndex = i % cols;
          const sourceX = colIndex * cellWidth;
          const sourceY = rowIndex * cellHeight;
          
          const canvas = document.createElement('canvas');
          canvas.width = originalWidth;
          canvas.height = originalHeight;
          const ctx = canvas.getContext('2d');
          if (!ctx) continue;

          ctx.drawImage(sourceImage, sourceX, sourceY, originalWidth, originalHeight, 0, 0, originalWidth, originalHeight);
          slicedImages.push(canvas.toDataURL('image/png'));
        }
      } else {
        throw new Error("Unsupported or invalid metadata format in the config file.");
      }
      setDisassembledImages(slicedImages);

    } catch (err) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("An unknown error occurred during disassembly.");
      }
    } finally {
      setIsLoading(false);
      if (tempImageUrl) {
        URL.revokeObjectURL(tempImageUrl);
      }
    }
  };

  const handleDownload = async (imgSrc: string, index: number) => {
    try {
      const response = await fetch(imgSrc);
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      
      const link = document.createElement('a');
      link.href = url;
      link.download = `disassembled-part-${index + 1}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (err) {
      setError("Failed to prepare image for download.");
      console.error(err);
    }
  };

  return (
    <div className="bg-slate-800/50 p-6 rounded-lg border border-slate-700 backdrop-blur-sm">
      <div className="flex items-center gap-3 mb-4">
        <ScissorsIcon />
        <h2 className="text-2xl font-bold text-blue-400">2. Disassemble Image</h2>
      </div>

      <div className="space-y-4">
        <div>
          <label htmlFor="stitched-image-input" className="group cursor-pointer block p-4 border-2 border-dashed border-slate-600 rounded-lg hover:border-blue-400 transition-colors">
            <div className="flex items-center gap-3">
              <UploadIcon className="h-8 w-8 !text-slate-400 group-hover:!text-blue-400"/>
              <div>
                <p className="font-semibold text-slate-300 group-hover:text-blue-400 transition-colors">Upload Stitched Image</p>
                <p className="text-sm text-slate-400 truncate">{stitchedImageFile?.name || 'Select a .png file...'}</p>
              </div>
            </div>
          </label>
          <input id="stitched-image-input" type="file" accept="image/*" onChange={handleImageFileSelect} className="hidden" />
        </div>
        <div>
          <label htmlFor="config-file-input" className="group cursor-pointer block p-4 border-2 border-dashed border-slate-600 rounded-lg hover:border-blue-400 transition-colors">
            <div className="flex items-center gap-3">
              <UploadIcon className="h-8 w-8 !text-slate-400 group-hover:!text-blue-400"/>
              <div>
                <p className="font-semibold text-slate-300 group-hover:text-blue-400 transition-colors">Upload Config File</p>
                <p className="text-sm text-slate-400">{configFile?.name || 'Select a .json file...'}</p>
              </div>
            </div>
          </label>
          <input id="config-file-input" type="file" accept=".json,application/json" onChange={handleConfigFileSelect} className="hidden" />
        </div>
      </div>
      
      <button
        onClick={disassembleImage}
        disabled={!stitchedImageFile || !configFile || isLoading}
        className="w-full mt-4 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-600 disabled:cursor-not-allowed text-white font-bold py-3 px-4 rounded-lg flex items-center justify-center transition-colors"
      >
        {isLoading ? <Spinner/> : 'Disassemble Image'}
      </button>

      {isLoading && !disassembledImages.length &&
        <div className="mt-4 flex flex-col items-center justify-center text-slate-300">
            <p className="mt-2">Analyzing and splitting image...</p>
        </div>
      }

      {error && <p className="text-red-400 mt-4 text-center">{error}</p>}

      {disassembledImages.length > 0 && (
        <div className="mt-6">
          <h3 className="text-xl font-semibold mb-3 text-slate-300">Disassembled Result:</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 bg-slate-900/50 p-4 rounded-lg">
            {disassembledImages.map((imgSrc, index) => (
              <div key={index} className="relative group">
                <img src={imgSrc} alt={`disassembled ${index}`} className="w-full h-auto object-cover rounded-md" />
                <button
                    onClick={() => handleDownload(imgSrc, index)}
                    className="absolute inset-0 bg-black/60 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity rounded-md cursor-pointer"
                    aria-label={`Download image ${index + 1}`}
                >
                    <DownloadIcon />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default Disassembler;