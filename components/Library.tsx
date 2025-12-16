import React, { useEffect, useState, useRef } from 'react';
import { supabase } from '../services/supabaseClient';
import { Book } from '../types';
import { parseFile } from '../services/fileService';
import { Plus, BookOpen, Trash2, Loader2, Clock } from 'lucide-react';

interface LibraryProps {
    onBookSelect: (book: Book) => void;
    user: any; // User object from Supabase
}

interface DBBook {
    id: string;
    title: string;
    author: string | null;
    content: string[]; // JSONB in DB, string[] here
    created_at: string;
}

const Library: React.FC<LibraryProps> = ({ onBookSelect, user }) => {
    const [books, setBooks] = useState<DBBook[]>([]);
    const [loading, setLoading] = useState(true);
    const [uploading, setUploading] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        fetchBooks();
    }, [user.id]);

    const fetchBooks = async () => {
        try {
            setLoading(true);
            const { data, error } = await supabase
                .from('books')
                .select('*')
                .eq('user_id', user.id)
                .order('created_at', { ascending: false });

            if (error) throw error;
            setBooks(data || []);
        } catch (err) {
            console.error('Error fetching library:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        // Restriction: Max 2 files
        if (books.length >= 2) {
            alert("Free plan limit reached. You can only store up to 2 books. Please delete an old book to upload a new one.");
            if (fileInputRef.current) fileInputRef.current.value = ''; // Reset input
            return;
        }

        try {
            setUploading(true);
            // 1. Parse File
            const parsedBook = await parseFile(file);

            // 2. Save to DB
            const { data, error } = await supabase
                .from('books')
                .insert({
                    user_id: user.id,
                    title: parsedBook.title || file.name.split('.')[0],
                    author: 'Unknown', // Parser doesn't extract author yet usually
                    content: parsedBook.content, // Arrays are automatically stringified for JSONB usually, but supbase js client handles it
                })
                .select()
                .single();

            if (error) throw error;

            // 3. Update Local State
            if (data) {
                setBooks([data, ...books]);
                // Optional: Auto-open newly uploaded book
                // onBookSelect({ ...parsedBook, id: data.id }); 
            }
        } catch (err) {
            console.error('Error uploading book:', err);
            alert('Failed to upload book. It might be too large for the current database configuration.');
        } finally {
            setUploading(false);
            if (fileInputRef.current) fileInputRef.current.value = '';
        }
    };

    const handleDelete = async (e: React.MouseEvent, bookId: string) => {
        e.stopPropagation();
        if (!confirm('Are you sure you want to delete this book?')) return;

        try {
            const { error } = await supabase
                .from('books')
                .delete()
                .eq('id', bookId);

            if (error) throw error;
            setBooks(books.filter(b => b.id !== bookId));
        } catch (err) {
            console.error('Error deleting book:', err);
        }
    };

    const handleBookClick = (book: DBBook) => {
        onBookSelect({
            id: book.id,
            title: book.title,
            content: book.content,
            fileName: book.title, // Approximation
        });
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center p-20">
                <Loader2 className="w-8 h-8 text-amber-500 animate-spin" />
            </div>
        );
    }

    return (
        <div className="container mx-auto px-6 py-8 animate-[fadeIn_0.5s_ease-out]">
            <div className="flex items-center justify-between mb-8">
                <h2 className="text-3xl font-serif font-bold text-stone-900">My Library</h2>

                <div className="flex gap-2">
                    <input
                        type="file"
                        ref={fileInputRef}
                        onChange={handleFileUpload}
                        accept=".txt,.pdf,.epub"
                        className="hidden"
                    />
                    <button
                        onClick={() => fileInputRef.current?.click()}
                        disabled={uploading}
                        className="bg-stone-900 text-white px-5 py-2.5 rounded-full text-sm font-bold shadow-lg hover:bg-stone-800 hover:-translate-y-0.5 transition-all flex items-center gap-2"
                    >
                        {uploading ? <Loader2 size={16} className="animate-spin" /> : <Plus size={18} />}
                        Add Book
                    </button>
                </div>
            </div>

            {books.length === 0 ? (
                <div className="text-center py-20 bg-white/50 rounded-3xl border border-stone-100 border-dashed">
                    <BookOpen size={48} className="mx-auto text-stone-300 mb-4" />
                    <h3 className="text-xl font-bold text-stone-700 mb-2">Your library is empty</h3>
                    <p className="text-stone-500 mb-6">Upload your first PDF or EPUB to start listening.</p>
                    <button
                        onClick={() => fileInputRef.current?.click()}
                        className="text-amber-600 font-bold hover:underline"
                    >
                        Upload a book now
                    </button>
                </div>
            ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                    {books.map(book => (
                        <div
                            key={book.id}
                            onClick={() => handleBookClick(book)}
                            className="group bg-white rounded-2xl shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden border border-stone-100 cursor-pointer flex flex-col relative"
                        >
                            {/* Cover Placeholder - Random Gradient based on ID char */}
                            <div className={`h-40 w-full bg-gradient-to-br from-amber-100 to-orange-100 flex items-center justify-center relative overflow-hidden`}>
                                <div className="absolute inset-0 bg-stone-900/0 group-hover:bg-stone-900/10 transition duration-300" />
                                <BookOpen className="text-amber-800/20 w-16 h-16 transform group-hover:scale-110 transition duration-500" />

                                {/* Delete Button (Visible on Hover) */}
                                <button
                                    onClick={(e) => handleDelete(e, book.id)}
                                    className="absolute top-2 right-2 p-2 bg-white/90 rounded-full text-red-500 opacity-0 group-hover:opacity-100 hover:bg-red-50 transition-all shadow-sm z-10"
                                    title="Delete Book"
                                >
                                    <Trash2 size={16} />
                                </button>
                            </div>

                            <div className="p-4 flex-1 flex flex-col">
                                <h3 className="font-bold text-stone-900 line-clamp-2 leading-tight mb-1 group-hover:text-amber-700 transition-colors">
                                    {book.title}
                                </h3>
                                <div className="text-xs text-stone-400 mb-3">
                                    {new Date(book.created_at).toLocaleDateString()}
                                </div>

                                {/* "Continue" Badge placeholder - This will be dynamic with next feature */}
                                <div className="mt-auto flex items-center gap-1 text-xs font-bold text-amber-600 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <Clock size={12} /> Read Now
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default Library;
