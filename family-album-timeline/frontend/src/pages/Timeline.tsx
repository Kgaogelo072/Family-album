import React, { useEffect, useState } from 'react';
import { TimelineEntry } from '../types';
import { timelineApi } from '../services/api';
import { ImageModal } from '../components/ImageModal';
import { Navbar } from '../components/Navbar';

export const Timeline: React.FC = () => {
  const [entries, setEntries] = useState<TimelineEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedEntry, setSelectedEntry] = useState<TimelineEntry | null>(null);
  const [thumbnailUrls, setThumbnailUrls] = useState<Record<number, string>>({});
  
  useEffect(() => {
    fetchTimeline();
  }, []);
  
  const fetchTimeline = async () => {
    try {
      const data = await timelineApi.getTimeline();
      setEntries(data);
    } catch (err) {
      setError('Failed to load timeline');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };
  
  const loadThumbnail = async (entryId: number) => {
    if (thumbnailUrls[entryId]) return; // Already loaded
    
    try {
      const url = await timelineApi.getImageUrl(entryId);
      setThumbnailUrls(prev => ({ ...prev, [entryId]: url }));
    } catch (err) {
      console.error('Failed to load thumbnail:', err);
    }
  };
  
  const truncateNote = (note: string, maxLength: number = 100) => {
    if (note.length <= maxLength) return note;
    return note.substring(0, maxLength) + '...';
  };
  
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="flex items-center justify-center py-20">
          <div className="text-xl text-gray-600">Loading timeline...</div>
        </div>
      </div>
    );
  }
  
  if (error) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="flex items-center justify-center py-20">
          <div className="text-xl text-red-600">{error}</div>
        </div>
      </div>
    );
  }
  
  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      
      <div className="container mx-auto px-4 py-8">
        <h1 className="text-4xl font-bold text-center text-gray-800 mb-12">
          Family Timeline
        </h1>
        
        {entries.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-xl text-gray-600">No timeline entries yet.</p>
            <p className="text-gray-500 mt-2">Ask an admin to add some memories!</p>
          </div>
        ) : (
          <div className="max-w-4xl mx-auto">
            {/* Timeline */}
            <div className="relative">
              {/* Vertical line */}
              <div className="absolute left-1/2 transform -translate-x-1/2 h-full w-1 bg-indigo-200"></div>
              
              {entries.map((entry, index) => {
                const isLeft = index % 2 === 0;
                
                return (
                  <div key={entry.id} className="relative mb-12">
                    <div className={`flex items-center ${isLeft ? 'flex-row' : 'flex-row-reverse'}`}>
                      {/* Content */}
                      <div className={`w-5/12 ${isLeft ? 'pr-8 text-right' : 'pl-8 text-left'}`}>
                        <div className="bg-white rounded-lg shadow-lg p-6 hover:shadow-xl transition">
                          <div className="text-sm text-indigo-600 font-semibold mb-2">
                            {new Date(entry.date).toLocaleDateString('en-US', {
                              year: 'numeric',
                              month: 'long',
                              day: 'numeric'
                            })}
                          </div>
                          
                          <p className="text-gray-700 mb-4">
                            {truncateNote(entry.note)}
                          </p>
                          
                          <button
                            onClick={() => {
                              setSelectedEntry(entry);
                            }}
                            onMouseEnter={() => loadThumbnail(entry.id)}
                            className="inline-block"
                          >
                            {thumbnailUrls[entry.id] ? (
                              <img
                                src={thumbnailUrls[entry.id]}
                                alt={`Timeline entry from ${entry.date}`}
                                className="w-full h-48 object-cover rounded-lg cursor-pointer hover:opacity-90 transition"
                              />
                            ) : (
                              <div className="w-full h-48 bg-gray-200 rounded-lg flex items-center justify-center cursor-pointer hover:bg-gray-300 transition">
                                <span className="text-gray-500">Click to view image</span>
                              </div>
                            )}
                          </button>
                        </div>
                      </div>
                      
                      {/* Center dot */}
                      <div className="absolute left-1/2 transform -translate-x-1/2 w-4 h-4 bg-indigo-600 rounded-full border-4 border-white shadow"></div>
                      
                      {/* Empty space on other side */}
                      <div className="w-5/12"></div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
      
      {selectedEntry && (
        <ImageModal
          entry={selectedEntry}
          onClose={() => setSelectedEntry(null)}
        />
      )}
    </div>
  );
};
