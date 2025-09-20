
import React from 'react';
import Stitcher from './components/Stitcher';
import Disassembler from './components/Disassembler';

const App: React.FC = () => {
  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 font-sans p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        <header className="text-center mb-10">
          <h1 className="text-4xl sm:text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-600">
            Image Stitcher & Splitter
          </h1>
          <p className="mt-4 text-lg text-slate-400 max-w-3xl mx-auto">
            Combine multiple images into one, then split them back apart with no quality loss. All processing is done in your browser.
          </p>
        </header>

        <main className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <Stitcher />
          <Disassembler />
        </main>

        <footer className="text-center mt-12 text-slate-500">
          <p>&copy; {new Date().getFullYear()} Image Stitcher. Built for seamless image manipulation.</p>
        </footer>
      </div>
    </div>
  );
};

export default App;
