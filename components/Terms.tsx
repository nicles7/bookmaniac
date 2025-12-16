import React from 'react';
import { ArrowLeft, FileText } from 'lucide-react';

interface Props {
  onBack: () => void;
}

const Terms: React.FC<Props> = ({ onBack }) => {
  return (
    <div className="min-h-screen bg-[#fffdf0] text-stone-900 font-sans p-6 md:p-12">
      <div className="max-w-3xl mx-auto">
        <button onClick={onBack} className="flex items-center gap-2 text-stone-500 hover:text-stone-900 transition mb-8 group">
          <ArrowLeft size={20} className="group-hover:-translate-x-1 transition-transform" /> Back to Home
        </button>

        <div className="bg-white/80 backdrop-blur-sm p-8 md:p-12 rounded-3xl shadow-xl border border-stone-100">
          <div className="w-16 h-16 bg-orange-100 rounded-2xl flex items-center justify-center text-orange-600 mb-6">
            <FileText size={32} />
          </div>

          <h1 className="text-4xl font-serif font-bold mb-8">Terms of Service</h1>

          <div className="space-y-8 text-stone-700 leading-relaxed">
            <section>
              <h2 className="text-xl font-bold text-stone-900 mb-3">1. Acceptance of Terms</h2>
              <p>
                By accessing and using Book Maniac, you accept and agree to be bound by the terms and provision of this agreement.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-bold text-stone-900 mb-3">2. Use License</h2>
              <p>
                Permission is granted to use Book Maniac for personal, non-commercial transitory viewing and listening only.
                This is the grant of a license, not a transfer of title.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-bold text-stone-900 mb-3">3. User Content & Copyright</h2>
              <p>
                You are solely responsible for the files you upload to the application. Book Maniac does not host or distribute content.
                By using the service, you confirm that you have the legal right to access and read the documents you upload.
                We do not condone piracy or copyright infringement.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-bold text-stone-900 mb-3">4. Disclaimer</h2>
              <p>
                The materials on Book Maniac's website are provided on an 'as is' basis. Book Maniac makes no warranties,
                expressed or implied, and hereby disclaims and negates all other warranties including, without limitation,
                implied warranties or conditions of merchantability, fitness for a particular purpose, or non-infringement of intellectual property.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-bold text-stone-900 mb-3">5. Governing Law</h2>
              <p>
                Any claim relating to Book Maniac's website shall be governed by the laws of the operating jurisdiction without regard to its conflict of law provisions.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-bold text-stone-900 mb-3">6. Operator Information</h2>
              <p>
                This website is operated by P Nicles Nirosh Kumar.
              </p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
};
export default Terms;