import React, { useEffect, useState } from 'react';
import { TimelineEntry } from '../types';
import { timelineApi } from '../services/api';
import { Navbar } from '../components/Navbar';

export const Admin: React.FC = () => {
  const [entries, setEntries] = useState<TimelineEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingEntry, setEditingEntry] = useState<TimelineEntry | null>(null);
  
  // Form state
  const [formDate, setFormDate] = useState('');
  const [formNote, setFormNote] = useState('');
  const [formImage, setFormImage] = useState<File | null>(null);
  const [formError, setFormError] = useState('');
  const [formLoading, setFormLoading] = useState(false);
  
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
  
  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formImage) {
      setFormError('Image is required');
      return;
    }
    
    setFormError('');
    setFormLoading(true);
    
    try {
      await timelineApi.createEntry(formDate, formNote, formImage);
      setShowCreateForm(false);
      resetForm();
      await fetchTimeline();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to create entry');
    } finally {
      setFormLoading(false);
    }
  };
  
  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!editingEntry) return;
    
    setFormError('');
    setFormLoading(true);
    
    try {
      await timelineApi.updateEntry(editingEntry.id, formDate, formNote);
      setEditingEntry(null);
      resetForm();
      await fetchTimeline();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to update entry');
    } finally {
      setFormLoading(false);
    }
  };
  
  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this entry?')) {
      return;
    }
    
    try {
      await timelineApi.deleteEntry(id);
      await fetchTimeline();
    } catch (err) {
      alert('Failed to delete entry');
      console.error(err);
    }
  };
  
  const startEdit = (entry: TimelineEntry) => {
    setEditingEntry(entry);
    setFormDate(entry.date);
    setFormNote(entry.note);
    setShowCreateForm(false);
  };
  
  const resetForm = () => {
    setFormDate('');
    setFormNote('');
    setFormImage(null);
    setFormError('');
    setEditingEntry(null);
  };
  
  const cancelForm = () => {
    resetForm();
    setShowCreateForm(false);
  };
  
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="flex items-center justify-center py-20">
          <div className="text-xl text-gray-600">Loading...</div>
        </div>
      </div>
    );
  }
  
  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-6xl mx-auto">
          <div className="flex justify-between items-center mb-8">
            <h1 className="text-4xl font-bold text-gray-800">Admin Panel</h1>
            <button
              onClick={() => {
                setShowCreateForm(true);
                setEditingEntry(null);
                resetForm();
              }}
              className="bg-indigo-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-indigo-700 transition"
            >
              + New Entry
            </button>
          </div>
          
          {error && (
            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-6">
              {error}
            </div>
          )}
          
          {/* Create/Edit Form */}
          {(showCreateForm || editingEntry) && (
            <div className="bg-white rounded-lg shadow-lg p-6 mb-8">
              <h2 className="text-2xl font-bold text-gray-800 mb-6">
                {editingEntry ? 'Edit Entry' : 'Create New Entry'}
              </h2>
              
              {formError && (
                <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
                  {formError}
                </div>
              )}
              
              <form onSubmit={editingEntry ? handleUpdate : handleCreate}>
                <div className="mb-4">
                  <label htmlFor="date" className="block text-sm font-medium text-gray-700 mb-2">
                    Date *
                  </label>
                  <input
                    id="date"
                    type="date"
                    value={formDate}
                    onChange={(e) => setFormDate(e.target.value)}
                    required
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none"
                  />
                </div>
                
                <div className="mb-4">
                  <label htmlFor="note" className="block text-sm font-medium text-gray-700 mb-2">
                    Note *
                  </label>
                  <textarea
                    id="note"
                    value={formNote}
                    onChange={(e) => setFormNote(e.target.value)}
                    required
                    rows={4}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none"
                    placeholder="Enter your note..."
                  />
                </div>
                
                {!editingEntry && (
                  <div className="mb-6">
                    <label htmlFor="image" className="block text-sm font-medium text-gray-700 mb-2">
                      Image *
                    </label>
                    <input
                      id="image"
                      type="file"
                      accept="image/*"
                      onChange={(e) => setFormImage(e.target.files?.[0] || null)}
                      required
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none"
                    />
                    <p className="text-sm text-gray-500 mt-1">
                      Image cannot be changed after creation. To change, delete and recreate.
                    </p>
                  </div>
                )}
                
                <div className="flex gap-4">
                  <button
                    type="submit"
                    disabled={formLoading}
                    className="bg-indigo-600 text-white px-6 py-2 rounded-lg font-semibold hover:bg-indigo-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {formLoading ? 'Saving...' : editingEntry ? 'Update' : 'Create'}
                  </button>
                  <button
                    type="button"
                    onClick={cancelForm}
                    className="bg-gray-300 text-gray-700 px-6 py-2 rounded-lg font-semibold hover:bg-gray-400 transition"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          )}
          
          {/* Entries List */}
          <div className="bg-white rounded-lg shadow-lg overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-100">
                <tr>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Date</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Note</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Created</th>
                  <th className="px-6 py-3 text-right text-sm font-semibold text-gray-700">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {entries.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-6 py-8 text-center text-gray-500">
                      No entries yet. Create your first one!
                    </td>
                  </tr>
                ) : (
                  entries.map((entry) => (
                    <tr key={entry.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 text-sm text-gray-900">
                        {new Date(entry.date).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-700 max-w-md truncate">
                        {entry.note}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-500">
                        {new Date(entry.created_at).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 text-right text-sm">
                        <button
                          onClick={() => startEdit(entry)}
                          className="text-indigo-600 hover:text-indigo-900 font-medium mr-4"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDelete(entry.id)}
                          className="text-red-600 hover:text-red-900 font-medium"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
