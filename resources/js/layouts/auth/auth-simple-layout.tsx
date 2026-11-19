import AppLogo from '@/components/app-logo';
import { Link } from '@inertiajs/react';

interface AuthLayoutProps {
    children: React.ReactNode;
    name?: string;
    title?: string;
    description?: string;
}

/**
 * Single 360px column, left-aligned like the rest of the app. No illustration.
 */
export default function AuthSimpleLayout({ children, title, description }: AuthLayoutProps) {
    return (
        <div className="bg-background flex min-h-svh flex-col items-center justify-center p-4 md:p-10">
            <div className="flex w-full max-w-[360px] flex-col gap-8">
                <Link href={route('home')} className="flex items-center self-start" aria-label="LearnHub">
                    <AppLogo />
                </Link>

                <div className="flex flex-col gap-1">
                    <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
                    {description && <p className="text-muted-foreground text-sm">{description}</p>}
                </div>

                {children}
            </div>
        </div>
    );
}
