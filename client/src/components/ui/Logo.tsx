import { Layers3 } from 'lucide-react';

export default function Logo() {

    return (
        <div className="flex items-center gap-3">

            <div className="flex h-10 w-10 items-center
                            justify-center rounded-xl
                            bg-indigo-600 text-white">

                <Layers3 size={24} />

            </div>

            <span className="text-2xl font-bold
                             tracking-tight text-white">
                Task<span className="text-indigo-400">Forge</span>
            </span>

        </div>
    );
}