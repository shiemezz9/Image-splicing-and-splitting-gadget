import React, { useState, useCallback } from 'react';
import type { OriginalImage } from '../types';
import ImageUploader from './ImageUploader';
import Spinner from './Spinner';
import { DownloadIcon } from './icons/DownloadIcon';
import { MagicWandIcon } from './icons/MagicWandIcon';

const Stitcher: React.FC = () => {
  const [originalImages, setOriginalImages] = useState<OriginalImage[]>([]);
  const [stitchedImage, setStitchedImage] = useState<string | null>(null);
  const [stitchedMetadata, setStitchedMetadata] = useState<object | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    setStitchedImage(null);
    setStitchedMetadata(null);
    setError(null);
    const files = event.target.files;
    if (!files || files.length === 0) {
      setOriginalImages([]);
      return;
    }

    const imagePromises: Promise<OriginalImage>[] = Array.from(files).map(file => {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => {
          const img = new Image();
          img.onload = () => {
            resolve({
              src: e.target?.result as string,
              width: img.width,
              height: img.height,
              name: file.name
            });
          };
          img.onerror = reject;
          img.src = e.target?.result as string;
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
    });

    Promise.all(imagePromises)
      .then(images => setOriginalImages(images))
      .catch(() => setError("Could not load one or more images. Please try again."));
  };

  const stitchImages = useCallback(async () => {
    if (originalImages.length < 2) {
      setError("Please upload at least two images to stitch.");
      return;
    }
    
    setIsLoading(true);
    setError(null);

    try {
      await new Promise(resolve => setTimeout(resolve, 100)); // allow UI update

      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        throw new Error("Could not get canvas context");
      }

      const cellWidth = Math.max(...originalImages.map(img => img.width));
      const cellHeight = Math.max(...originalImages.map(img => img.height));

      const cols = Math.ceil(Math.sqrt(originalImages.length));
      const rows = Math.ceil(originalImages.length / cols);

      canvas.width = cols * cellWidth;
      canvas.height = rows * cellHeight;
      
      for (let i = 0; i < originalImages.length; i++) {
        const imgData = originalImages[i];
        const img = new Image();
        img.src = imgData.src;
        await new Promise<void>(resolve => img.onload = () => resolve());

        const rowIndex = Math.floor(i / cols);
        const colIndex = i % cols;
        
        const drawX = colIndex * cellWidth;
        const drawY = rowIndex * cellHeight;

        ctx.drawImage(img, drawX, drawY, imgData.width, imgData.height);
      }

      const imageDataUrl = canvas.toDataURL('image/png');
      
      const metadata = {
        type: 'matrix',
        cols,
        cellWidth,
        cellHeight,
        images: originalImages.map(img => ({ w: img.width, h: img.height })),
      };
      
      setStitchedImage(imageDataUrl);
      setStitchedMetadata(metadata);

    } catch (err) {
      setError("An error occurred while stitching the images.");
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }, [originalImages]);

  const handleImageDownload = async () => {
    if (!stitchedImage) return;
    try {
      const response = await fetch(stitchedImage);
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'stitched-image.png';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (err) {
      setError("Failed to prepare image for download.");
      console.error(err);
    }
  };

  const handleConfigDownload = () => {
    if (!stitchedMetadata) return;
    try {
      const metadataStr = JSON.stringify(stitchedMetadata, null, 2);
      const blob = new Blob([metadataStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'stitched-config.json';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (err) {
      setError("Failed to prepare config for download.");
      console.error(err);
    }
  };

  return (
    <div className="bg-slate-800/50 p-6 rounded-lg border border-slate-700 backdrop-blur-sm">
      <div className="flex items-center gap-3 mb-4">
        <MagicWandIcon />
        <h2 className="text-2xl font-bold text-cyan-400">1. Stitch Images</h2>
      </div>

      <ImageUploader 
        id="stitch-uploader"
        label="Select Images to Stitch"
        onChange={handleImageUpload}
        multiple={true}
      />

      {originalImages.length > 0 && (
        <div className="mt-4">
          <h3 className="font-semibold mb-2 text-slate-300">Image Previews:</h3>
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2 bg-slate-900/50 p-2 rounded-md">
            {originalImages.map((img, index) => (
              <img key={index} src={img.src} alt={`preview ${index}`} className="w-full h-auto object-cover rounded" title={img.name} />
            ))}
          </div>
          <button
            onClick={stitchImages}
            disabled={isLoading}
            className="w-full mt-4 bg-cyan-600 hover:bg-cyan-500 disabled:bg-slate-600 disabled:cursor-not-allowed text-white font-bold py-3 px-4 rounded-lg flex items-center justify-center transition-colors"
          >
            {isLoading ? <Spinner /> : 'Stitch Images'}
          </button>
        </div>
      )}
      
      {error && <p className="text-red-400 mt-4 text-center">{error}</p>}

      {stitchedImage && (
        <div className="mt-6">
          <h3 className="text-xl font-semibold mb-3 text-slate-300">Stitched Result:</h3>
          <div className="bg-slate-900/50 p-2 rounded-lg">
            <img src={stitchedImage} alt="Stitched result" className="max-w-full h-auto mx-auto rounded-md" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
            <button
              onClick={handleImageDownload}
              className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-3 px-4 rounded-lg flex items-center justify-center transition-colors"
            >
              <DownloadIcon />
              <span className="ml-2">Download Image (.png)</span>
            </button>
            <button
              onClick={handleConfigDownload}
              className="w-full bg-slate-600 hover:bg-slate-500 text-white font-bold py-3 px-4 rounded-lg flex items-center justify-center transition-colors"
            >
              <DownloadIcon />
              <span className="ml-2">Download Config (.json)</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Stitcher;