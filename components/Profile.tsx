import React, { useEffect, useState } from 'react';
import { supabase } from '../services/supabaseClient';
import { User } from '@supabase/supabase-js';
import { ArrowLeft, User as UserIcon, Phone, Mail, Save, LogOut, Loader2, AlertCircle, CheckCircle, Clock, BookOpen } from 'lucide-react';

interface ProfileProps {
    onBack: () => void;
    user: User;
}

interface ProfileData {
    full_name: string;
    phone_code: string;
    phone_number: string;
    email: string; // Read-only usually
}

const COUNTRY_CODES = [
    { code: '+1', country: 'US/CA' },
    { code: '+44', country: 'UK' },
    { code: '+91', country: 'IN' },
    { code: '+61', country: 'AU' },
    { code: '+81', country: 'JP' },
    { code: '+49', country: 'DE' },
    { code: '+33', country: 'FR' },
    { code: '+86', country: 'CN' },
    { code: '+55', country: 'BR' },
    { code: '+7', country: 'RU' },
    { code: '+27', country: 'ZA' },
];

const Profile: React.FC<ProfileProps> = ({ onBack, user }) => {
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [successMsg, setSuccessMsg] = useState<string | null>(null);

    const [formData, setFormData] = useState<ProfileData>({
        full_name: '',
        phone_code: '+1',
        phone_number: '',
        email: user.email || '',
    });

    const [analytics, setAnalytics] = useState({ minutes: 0 });

    useEffect(() => {
        fetchProfile();
        fetchAnalytics();
    }, [user.id]);

    const fetchAnalytics = async () => {
        const { data } = await supabase
            .from('daily_analytics')
            .select('minutes_listened')
            .eq('user_id', user.id);

        if (data) {
            const totalMinutes = data.reduce((acc, curr) => acc + (curr.minutes_listened || 0), 0);
            setAnalytics({ minutes: totalMinutes });
        }
    };

    const fetchProfile = async () => {
        try {
            setLoading(true);
            const { data, error } = await supabase
                .from('profiles')
                .select('*')
                .eq('id', user.id)
                .single();

            if (error) {
                // If no profile found (rare now with trigger), default to user meta
                if (error.code === 'PGRST116') {
                    setFormData(prev => ({
                        ...prev,
                        full_name: user.user_metadata.full_name || '',
                    }));
                } else {
                    throw error;
                }
            } else if (data) {
                setFormData({
                    full_name: data.full_name || '',
                    phone_code: data.phone_code || '+1',
                    phone_number: data.phone_number || '',
                    email: user.email || '', // Keep email from auth object as truth
                });
            }
        } catch (err: any) {
            console.error('Error fetching profile:', err);
            // Don't show visible error for fetch fail, just let them edit empty fields
        } finally {
            setLoading(false);
        }
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        setError(null);
        setSuccessMsg(null);

        try {
            const updates = {
                id: user.id,
                full_name: formData.full_name,
                phone_code: formData.phone_code,
                phone_number: formData.phone_number,
                updated_at: new Date().toISOString(),
            };

            const { error } = await supabase
                .from('profiles')
                .upsert(updates);

            if (error) throw error;

            // Also update Auth metadata for consistency (optional but good)
            await supabase.auth.updateUser({
                data: { full_name: formData.full_name }
            });

            setSuccessMsg("Profile updated successfully!");

            // Clear success message after 3 seconds
            setTimeout(() => setSuccessMsg(null), 3000);

        } catch (err: any) {
            console.error('Error updating profile:', err);
            setError('Failed to update profile. Please try again.');
        } finally {
            setSaving(false);
        }
    };

    const handleSignOut = async () => {
        await supabase.auth.signOut();
        onBack(); // Go home/login
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-[#fffdf0] flex items-center justify-center">
                <Loader2 className="w-8 h-8 text-amber-500 animate-spin" />
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[#fffdf0] p-4 md:p-8 font-sans animate-[fadeIn_0.5s_ease-out]">
            <div className="max-w-2xl mx-auto">

                <div className="flex items-center justify-between mb-6">
                    <button onClick={onBack} className="flex items-center gap-2 text-stone-500 hover:text-stone-900 transition group p-2 -ml-2 rounded-lg hover:bg-black/5">
                        <ArrowLeft size={20} className="group-hover:-translate-x-1 transition-transform" />
                        <span className="font-medium">Back</span>
                    </button>
                    {/* <h1 className="text-xl font-bold text-stone-900">Settings</h1> */}
                    <div className="w-20"></div>
                </div>

                <div className="bg-white/80 backdrop-blur-md rounded-3xl shadow-xl border border-stone-100 overflow-hidden relative">

                    {/* Top Decorative Banner with Motivational Content */}
                    <div className="bg-gradient-to-r from-amber-500 to-orange-600 p-8 text-white relative overflow-hidden">
                        <div className="absolute top-0 right-0 p-10 bg-white/10 rounded-full blur-3xl transform translate-x-1/2 -translate-y-1/2"></div>
                        <div className="absolute bottom-0 left-0 p-12 bg-black/5 rounded-full blur-2xl transform -translate-x-1/3 translate-y-1/3"></div>

                        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                            <div>
                                <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/20 backdrop-blur-sm rounded-full text-xs font-bold tracking-widest uppercase mb-3 border border-white/20">
                                    <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></span>
                                    Book Lover
                                </div>
                                <h2 className="text-3xl md:text-4xl font-serif font-bold text-white mb-1">
                                    Road to Wisdom
                                </h2>
                                <p className="text-orange-100 text-sm md:text-base max-w-md">
                                    "A reader lives a thousand lives before he dies."
                                </p>
                            </div>

                            {/* Level/Badge Icon */}
                            {/* Level/Badge Icon - Removed */}
                        </div>
                    </div>

                    <div className="px-8 pb-8 pt-8">

                        {/* Analytics Stats */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
                            <div className="group bg-white p-6 rounded-2xl border border-stone-100 shadow-sm hover:shadow-md transition-all relative overflow-hidden">
                                <div className="absolute right-0 top-0 p-16 bg-gradient-to-br from-amber-50 to-transparent rounded-bl-full opacity-50 transition md:group-hover:scale-110 duration-500"></div>
                                <div className="relative z-10 flex justify-between items-start">
                                    <div>
                                        <div className="text-xs font-bold text-stone-400 uppercase tracking-widest mb-2">Minutes Listened</div>
                                        <div className="text-4xl font-serif font-bold text-stone-800">{analytics.minutes}</div>
                                    </div>
                                    <div className="w-10 h-10 bg-amber-50 rounded-full flex items-center justify-center text-amber-500">
                                        <Clock size={20} />
                                    </div>
                                </div>
                            </div>

                            <div className="group bg-white p-6 rounded-2xl border border-stone-100 shadow-sm hover:shadow-md transition-all relative overflow-hidden">
                                <div className="absolute right-0 top-0 p-16 bg-gradient-to-br from-blue-50 to-transparent rounded-bl-full opacity-50 transition md:group-hover:scale-110 duration-500"></div>
                                <div className="relative z-10 flex justify-between items-start">
                                    <div>
                                        <div className="text-xs font-bold text-stone-400 uppercase tracking-widest mb-2">Books Completed</div>
                                        <div className="text-4xl font-serif font-bold text-stone-800">-</div>
                                    </div>
                                    <div className="w-10 h-10 bg-blue-50 rounded-full flex items-center justify-center text-blue-500">
                                        <BookOpen size={20} />
                                    </div>
                                </div>
                            </div>
                        </div>

                        {error && (
                            <div className="mb-6 p-4 bg-red-50 text-red-600 rounded-xl flex items-center gap-3 border border-red-100">
                                <AlertCircle size={20} />
                                <span>{error}</span>
                            </div>
                        )}

                        {successMsg && (
                            <div className="mb-6 p-4 bg-green-50 text-green-700 rounded-xl flex items-center gap-3 border border-green-100">
                                <CheckCircle size={20} />
                                <span>{successMsg}</span>
                            </div>
                        )}

                        <form onSubmit={handleSave} className="space-y-6">

                            {/* Read Only Email */}
                            <div className="space-y-2">
                                <label className="text-sm font-bold text-stone-500 uppercase tracking-wider">Email Address</label>
                                <div className="flex items-center gap-3 px-4 py-3 bg-stone-100 rounded-xl text-stone-500 cursor-not-allowed border border-stone-200">
                                    <Mail size={18} />
                                    <span>{formData.email}</span>
                                </div>
                            </div>

                            {/* Full Name */}
                            <div className="space-y-2">
                                <label className="text-sm font-bold text-stone-500 uppercase tracking-wider">Full Name</label>
                                <div className="relative">
                                    <div className="absolute left-4 top-1/2 -translate-y-1/2 text-stone-400">
                                        <UserIcon size={18} />
                                    </div>
                                    <input
                                        type="text"
                                        value={formData.full_name}
                                        onChange={e => setFormData({ ...formData, full_name: e.target.value })}
                                        className="w-full pl-11 pr-4 py-3 bg-white border border-stone-200 rounded-xl focus:ring-2 focus:ring-amber-400 outline-none transition text-stone-800 font-medium"
                                        placeholder="Enter your name"
                                    />
                                </div>
                            </div>

                            {/* Phone Number */}
                            <div className="space-y-2">
                                <label className="text-sm font-bold text-stone-500 uppercase tracking-wider">Phone Number</label>
                                <div className="flex gap-3">
                                    <div className="relative w-32">
                                        <select
                                            value={formData.phone_code}
                                            onChange={e => setFormData({ ...formData, phone_code: e.target.value })}
                                            className="w-full px-3 py-3 bg-white border border-stone-200 rounded-xl focus:ring-2 focus:ring-amber-400 outline-none transition text-stone-800 appearance-none font-medium cursor-pointer"
                                        >
                                            {COUNTRY_CODES.map(c => (
                                                <option key={c.code} value={c.code}>{c.code}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div className="relative flex-1">
                                        <div className="absolute left-4 top-1/2 -translate-y-1/2 text-stone-400">
                                            <Phone size={18} />
                                        </div>
                                        <input
                                            type="tel"
                                            value={formData.phone_number}
                                            onChange={e => setFormData({ ...formData, phone_number: e.target.value })}
                                            className="w-full pl-11 pr-4 py-3 bg-white border border-stone-200 rounded-xl focus:ring-2 focus:ring-amber-400 outline-none transition text-stone-800 font-medium"
                                            placeholder="Mobile number"
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Action Buttons */}
                            <div className="pt-6 flex flex-col md:flex-row gap-4">
                                <button
                                    type="button"
                                    onClick={handleSignOut}
                                    className="flex-1 py-3 px-6 bg-stone-100 text-stone-600 font-bold rounded-xl hover:bg-stone-200 transition flex items-center justify-center gap-2"
                                >
                                    <LogOut size={18} /> Sign Out
                                </button>
                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="flex-[2] py-3 px-6 bg-gradient-to-r from-amber-500 to-orange-600 text-white font-bold rounded-xl shadow-lg shadow-orange-500/30 hover:shadow-orange-500/50 hover:-translate-y-0.5 transition-all flex items-center justify-center gap-2"
                                >
                                    {saving ? <Loader2 size={20} className="animate-spin" /> : <Save size={20} />}
                                    Save Changes
                                </button>
                            </div>

                        </form>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Profile;
