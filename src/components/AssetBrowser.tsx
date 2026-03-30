import React, { useState, useEffect } from 'react';
import { Search, Filter, MapPin, Users, Clock, ArrowRight, CheckCircle2, XCircle, History, Edit2, ChevronLeft, ChevronRight, Plus, Trash2, Table } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import AssetHistoryModal from './AssetHistoryModal.tsx';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { useDialog } from './ui/Dialog.tsx';
import { exportToExcel } from '../utils/exportUtils';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface Asset {
  id: string;
  name: string;
  category: string;
  location: string;
  capacity?: number;
  status: string;
  description: string;
  image_url: string;
  images?: string; // JSON string of array
  purchase_cost?: number;
}

interface AssetBrowserProps {
  onBook: (asset: Asset) => void;
}

const ImageSlider: React.FC<{ images: string[] }> = ({ images }) => {
  const [currentIndex, setCurrentIndex] = useState(0);

  if (!images || images.length === 0) return null;

  const next = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentIndex((prev) => (prev + 1) % images.length);
  };

  const prev = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentIndex((prev) => (prev - 1 + images.length) % images.length);
  };

  return (
    <div className="relative w-full h-full group/slider">
      <img 
        src={images[currentIndex]} 
        alt={`Slide ${currentIndex}`}
        className="w-full h-full object-cover transition-transform duration-500"
        referrerPolicy="no-referrer"
      />
      {images.length > 1 && (
        <>
          <button 
            onClick={prev}
            className="absolute left-2 top-1/2 -translate-y-1/2 p-1 bg-zinc-950/50 backdrop-blur-md rounded-full text-white opacity-0 group-hover/slider:opacity-100 transition-opacity"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button 
            onClick={next}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-1 bg-zinc-950/50 backdrop-blur-md rounded-full text-white opacity-0 group-hover/slider:opacity-100 transition-opacity"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1">
            {images.map((_, i) => (
              <div 
                key={i} 
                className={cn(
                  "w-1.5 h-1.5 rounded-full transition-all",
                  i === currentIndex ? "bg-emerald-500 w-3" : "bg-white/50"
                )}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
};

const AssetBrowser: React.FC<AssetBrowserProps> = ({ onBook }) => {
  const dialog = useDialog();
  const [assets, setAssets] = useState<Asset[]>([]);
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');
  const [viewingHistory, setViewingHistory] = useState<Asset | null>(null);

  const [isAddingAsset, setIsAddingAsset] = useState(false);
  const [editingAsset, setEditingAsset] = useState<Asset | null>(null);
  
  const initialNewAsset: Asset = {
    id: `AST-${Math.floor(1000 + Math.random() * 9000)}`,
    name: '',
    category: 'Meeting Room',
    location: 'Floor 1',
    status: 'Available',
    description: '',
    image_url: '',
    images: JSON.stringify([]),
    purchase_cost: 0
  };

  const [newAsset, setNewAsset] = useState<Asset>(initialNewAsset);
  const [imageUrls, setImageUrls] = useState<string[]>([]);

  const fetchAssets = () => {
    fetch(`/api/assets`)
      .then(res => res.json())
      .then(data => setAssets(data));
  };

  useEffect(() => {
    fetchAssets();
  }, []);

  const handleFileChange = (index: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        const next = [...imageUrls];
        next[index] = base64String;
        setImageUrls(next);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAddAsset = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = editingAsset ? `/api/assets/${editingAsset.id}` : `/api/assets`;
    const method = editingAsset ? 'PUT' : 'POST';
    
    const payload = {
      ...newAsset,
      images: JSON.stringify(imageUrls),
      image_url: imageUrls[0] || ''
    };

    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (res.ok) {
      setIsAddingAsset(false);
      setEditingAsset(null);
      setNewAsset(initialNewAsset);
      setImageUrls([]);
      fetchAssets();
    }
  };

  const handleEditAsset = (asset: Asset) => {
    setEditingAsset(asset);
    setNewAsset(asset);
    try {
      const parsedImages = JSON.parse(asset.images || '[]');
      setImageUrls(parsedImages.length > 0 ? parsedImages : [asset.image_url]);
    } catch (e) {
      setImageUrls([asset.image_url]);
    }
    setIsAddingAsset(true);
  };

  const handleDeleteAsset = async (id: string) => {
    const confirmed = await dialog.confirm('Delete Asset', 'Are you sure you want to delete this asset?');
    if (!confirmed) return;
    const res = await fetch(`/api/assets/${id}`, { method: 'DELETE' });
    if (res.ok) {
      fetchAssets();
    }
  };

  const addImageUrlField = () => {
    setImageUrls([...imageUrls, '']);
  };

  const removeImageUrlField = (index: number) => {
    setImageUrls(imageUrls.filter((_, i) => i !== index));
  };

  const categories = ['All', 'Meeting Room', 'Vehicle', 'Laptop Pool', 'Projector', 'Furniture'];

  const filteredAssets = assets.filter(asset => {
    const matchesSearch = asset.name.toLowerCase().includes(search.toLowerCase()) || 
                         asset.description.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = activeCategory === 'All' || asset.category === activeCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="p-8 space-y-8 max-w-7xl mx-auto">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h2 className="text-3xl font-bold text-zinc-100 tracking-tight">Asset Browser</h2>
          <p className="text-zinc-500 mt-1">Find and book the resources you need.</p>
        </div>
        
        <div className="flex flex-col sm:flex-row gap-3">
          <button 
            onClick={() => {
              const data = filteredAssets.map(a => ({
                'ID': a.id,
                'Name': a.name,
                'Category': a.category,
                'Location': a.location,
                'Status': a.status,
                'Value': a.purchase_cost || 0,
                'Description': a.description
              }));
              exportToExcel(data, `Asset_List_${new Date().toISOString().split('T')[0]}`);
            }}
            className="flex items-center justify-center gap-2 bg-zinc-900 border border-zinc-800 px-4 py-2 rounded-xl text-sm font-bold text-zinc-400 hover:text-emerald-500 hover:border-emerald-500/50 transition-all"
          >
            <Table className="w-4 h-4" />
            Excel
          </button>
          <button 
            onClick={() => setIsAddingAsset(true)}
            className="flex items-center justify-center gap-2 bg-emerald-500 text-zinc-950 px-4 py-2 rounded-xl text-sm font-bold hover:bg-emerald-400 transition-colors"
          >
            Add Asset
          </button>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
            <input 
              type="text"
              placeholder="Search assets..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="bg-zinc-900 border border-zinc-800 rounded-xl pl-10 pr-4 py-2 text-sm text-zinc-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500/50 w-full sm:w-64 transition-all"
            />
          </div>
          <button className="flex items-center gap-2 bg-zinc-900 border border-zinc-800 px-4 py-2 rounded-xl text-sm text-zinc-400 hover:text-zinc-200 transition-colors">
            <Filter className="w-4 h-4" />
            Filters
          </button>
        </div>
      </header>

      <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
        {categories.map(cat => (
          <button
            key={cat}
            onClick={() => setActiveCategory(cat)}
            className={cn(
              "px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all",
              activeCategory === cat 
                ? "bg-emerald-500 text-zinc-950" 
                : "bg-zinc-900 text-zinc-400 border border-zinc-800 hover:border-zinc-700"
            )}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        <AnimatePresence mode="popLayout">
          {filteredAssets.map((asset) => {
            let images: string[] = [];
            try {
              images = JSON.parse(asset.images || '[]');
              if (images.length === 0 && asset.image_url) images = [asset.image_url];
            } catch (e) {
              if (asset.image_url) images = [asset.image_url];
            }

            return (
              <motion.div
                layout
                key={asset.id}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="group bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden hover:border-zinc-700 transition-all duration-300"
              >
                <div className="aspect-video relative overflow-hidden">
                  <ImageSlider images={images} />
                  <div className="absolute top-4 left-4">
                    <span className={cn(
                      "px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider",
                      asset.status === 'Available' ? "bg-emerald-500/90 text-zinc-950" : "bg-red-500/90 text-white"
                    )}>
                      {asset.status}
                    </span>
                  </div>
                  <div className="absolute top-4 right-4 flex gap-2">
                    <button 
                      onClick={() => handleEditAsset(asset)}
                      className="p-2 bg-zinc-950/50 backdrop-blur-md rounded-lg text-zinc-400 hover:text-emerald-500 opacity-0 group-hover:opacity-100 transition-all"
                      title="Edit Asset"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button 
                      onClick={() => setViewingHistory(asset)}
                      className="p-2 bg-zinc-950/50 backdrop-blur-md rounded-lg text-zinc-400 hover:text-zinc-100 opacity-0 group-hover:opacity-100 transition-all"
                      title="View History"
                    >
                      <History className="w-4 h-4" />
                    </button>
                    <button 
                      onClick={() => handleDeleteAsset(asset.id)}
                      className="p-2 bg-red-500/50 backdrop-blur-md rounded-lg text-white hover:bg-red-500 opacity-0 group-hover:opacity-100 transition-all"
                      title="Delete Asset"
                    >
                      <XCircle className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                
                <div className="p-6 space-y-4">
                  <div onClick={() => setViewingHistory(asset)} className="cursor-pointer">
                    <div className="flex items-start justify-between">
                      <h3 className="text-lg font-bold text-zinc-100 group-hover:text-emerald-500 transition-colors">{asset.name}</h3>
                      <span className="text-xs text-zinc-500 font-mono">{asset.id}</span>
                    </div>
                    <p className="text-zinc-500 text-sm line-clamp-2 mt-1">{asset.description}</p>
                    {asset.purchase_cost !== undefined && asset.purchase_cost !== null && (
                      <p className="text-emerald-500 text-xs font-bold mt-2">Value: Rp {asset.purchase_cost.toLocaleString()}</p>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-4 py-4 border-y border-zinc-800/50">
                    <div className="flex items-center gap-2 text-zinc-400">
                      <MapPin className="w-4 h-4 text-emerald-500" />
                      <span className="text-xs">{asset.location}</span>
                    </div>
                    {asset.capacity && (
                      <div className="flex items-center gap-2 text-zinc-400">
                        <Users className="w-4 h-4 text-emerald-500" />
                        <span className="text-xs">{asset.capacity} People</span>
                      </div>
                    )}
                    <div className="flex items-center gap-2 text-zinc-400">
                      <Clock className="w-4 h-4 text-emerald-500" />
                      <span className="text-xs">Next: 09:00 AM</span>
                    </div>
                  </div>

                  <button
                    disabled={asset.status !== 'Available'}
                    onClick={() => onBook(asset)}
                    className={cn(
                      "w-full flex items-center justify-center gap-2 py-3 rounded-xl font-semibold transition-all group/btn",
                      asset.status === 'Available'
                        ? "bg-zinc-100 text-zinc-950 hover:bg-emerald-500 hover:text-zinc-950"
                        : "bg-zinc-800 text-zinc-500 cursor-not-allowed"
                    )}
                  >
                    {asset.status === 'Available' ? 'Book Now' : 'Not Available'}
                    <ArrowRight className="w-4 h-4 group-hover/btn:translate-x-1 transition-transform" />
                  </button>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {isAddingAsset && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/80 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-zinc-900 border border-zinc-800 rounded-2xl p-8 w-full max-w-lg shadow-2xl max-h-[90vh] overflow-y-auto scrollbar-hide"
            >
              <h3 className="text-2xl font-bold text-zinc-100 mb-6">{editingAsset ? 'Edit Asset' : 'Add New Asset'}</h3>
              <form onSubmit={handleAddAsset} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Asset ID</label>
                    <input 
                      type="text" 
                      value={newAsset.id} 
                      onChange={e => setNewAsset({ ...newAsset, id: e.target.value })}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2 text-zinc-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Name</label>
                    <input 
                      type="text" 
                      value={newAsset.name} 
                      onChange={e => setNewAsset({ ...newAsset, name: e.target.value })}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2 text-zinc-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                      required
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Category</label>
                    <select 
                      value={newAsset.category} 
                      onChange={e => setNewAsset({ ...newAsset, category: e.target.value })}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2 text-zinc-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                    >
                      {categories.filter(c => c !== 'All').map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Location</label>
                    <input 
                      type="text" 
                      value={newAsset.location} 
                      onChange={e => setNewAsset({ ...newAsset, location: e.target.value })}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2 text-zinc-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                      required
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Purchase Cost (Rp)</label>
                  <input 
                    type="number" 
                    value={newAsset.purchase_cost} 
                    onChange={e => setNewAsset({ ...newAsset, purchase_cost: Number(e.target.value) })}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2 text-zinc-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Description</label>
                  <textarea 
                    value={newAsset.description} 
                    onChange={e => setNewAsset({ ...newAsset, description: e.target.value })}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2 text-zinc-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 h-24"
                    required
                  />
                </div>
                
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Asset Photos (Local Upload)</label>
                    <button 
                      type="button"
                      onClick={addImageUrlField}
                      className="text-emerald-500 hover:text-emerald-400 p-1"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="space-y-2">
                    {imageUrls.map((url, index) => (
                      <div key={index} className="flex flex-col gap-2 p-3 bg-zinc-950 border border-zinc-800 rounded-xl">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 rounded-lg bg-zinc-900 overflow-hidden flex-shrink-0 border border-zinc-800">
                            {url ? (
                              <img src={url} alt="Preview" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-zinc-700">
                                <Plus className="w-4 h-4" />
                              </div>
                            )}
                          </div>
                          <div className="flex-1">
                            <input 
                              type="file" 
                              accept="image/*"
                              onChange={e => handleFileChange(index, e)}
                              className="hidden"
                              id={`file-upload-${index}`}
                            />
                            <label 
                              htmlFor={`file-upload-${index}`}
                              className="inline-block px-3 py-1.5 bg-zinc-900 border border-zinc-800 rounded-lg text-xs font-bold text-zinc-400 hover:text-zinc-100 cursor-pointer transition-colors"
                            >
                              {url ? 'Change Image' : 'Choose Image'}
                            </label>
                          </div>
                          {imageUrls.length > 1 && (
                            <button 
                              type="button"
                              onClick={() => removeImageUrlField(index)}
                              className="p-2 text-zinc-500 hover:text-red-500 transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex gap-3 pt-4">
                  <button 
                    type="button"
                    onClick={() => {
                      setIsAddingAsset(false);
                      setEditingAsset(null);
                      setNewAsset(initialNewAsset);
                      setImageUrls(['https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&q=80&w=800']);
                    }}
                    className="flex-1 py-3 rounded-xl font-bold text-zinc-400 hover:text-zinc-100 transition-colors"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    className="flex-1 bg-emerald-500 text-zinc-950 py-3 rounded-xl font-bold hover:bg-emerald-400 transition-colors"
                  >
                    {editingAsset ? 'Update Asset' : 'Save Asset'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}

        {viewingHistory && (
          <AssetHistoryModal 
            asset={viewingHistory} 
            onClose={() => setViewingHistory(null)} 
          />
        )}
      </AnimatePresence>
    </div>
  );
};

export default AssetBrowser;
