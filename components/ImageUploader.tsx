
import React from 'react';
import { UploadIcon } from './icons/UploadIcon';

interface ImageUploaderProps {
  id: string;
  label: string;
  onChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  multiple: boolean;
}

const ImageUploader: React.FC<ImageUploaderProps> = ({ id, label, onChange, multiple }) => {
  return (
    <div>
      <label htmlFor={id} className="cursor-pointer group">
        <div className="border-2 border-dashed border-slate-600 group-hover:border-cyan-400 p-8 rounded-lg text-center transition-colors">
          <UploadIcon className="mx-auto" />
          <p className="mt-2 text-slate-400 group-hover:text-cyan-400 transition-colors">{label}</p>
        </div>
      </label>
      <input
        id={id}
        type="file"
        accept="image/*"
        onChange={onChange}
        multiple={multiple}
        className="hidden"
      />
    </div>
  );
};

export default ImageUploader;
