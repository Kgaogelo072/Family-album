import React, { useEffect, useState } from 'react';
import { TimelineEntry } from '../types';
import { timelineApi } from '../services/api';

interface ImageModalProps {
  entry: TimelineEntry;
  onClose: () => void;
}

export const ImageModal: React.FC<ImageModalProps> = ({ entry, onClose }) => {
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  
  useEffect(() => {
    const fetchImageUrl = async () => {
      try {
        const url = await timelineApi.getImageUrl(entry.id);
        setImageUrl(url);
      } catch (error) {
        console.error('Failed to fetch image URL:', error);
      } finally {
        setLoading(false);
      }
    };
    
    fetchImageUrl();
  }, [entry.id]);
  
  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };
  
  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4"
      onClick={handleBackdropClick}
    >
      <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex justify-between items-start mb-4">
            <h2 className="text-2xl font-bold text-gray-800">
              {new Date(entry.date).toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'long',
                day: 'numeric'
              })}
            </h2>
            <button
              onClick={onClose}
              className="text-gray-500 hover:text-gray-700 text-3xl leading-none"
            >
              &times;
            </button>
          </div>
          
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="text-gray-600">Loading image...</div>
            </div>
          ) : imageUrl ? (
            <img
              src={imageUrl}
              alt={`Timeline entry from ${entry.date}`}
              className="w-full h-auto rounded-lg mb-4"
            />
          ) : (
            <div className="flex items-center justify-center py-12 bg-gray-100 rounded-lg mb-4">
              <div className="text-gray-600">Failed to load image</div>
            </div>
          )}
          
          <div className="prose max-w-none">
            <p className="text-gray-700 whitespace-pre-wrap">{entry.note}</p>
          </div>
        </div>
      </div>
    </div>
  );
};
