
import React from 'react';

const Loader: React.FC = () => {
  return (
    <div className="absolute inset-0 bg-gray-800 bg-opacity-80 flex flex-col items-center justify-center z-10">
      <div className="w-16 h-16 border-4 border-dashed rounded-full animate-spin border-cyan-400"></div>
      <p className="mt-4 text-white text-lg font-semibold">AI is styling...</p>
    </div>
  );
};

export default Loader;
