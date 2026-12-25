import { Link } from '@inertiajs/react';

const TABS = [
    { id: 'cards', label: 'Business cards', route: 'studio.cards.index' },
    { id: 'brochures', label: 'Brochures', route: 'studio.brochures.index' },
    { id: 'quotations', label: 'Quotations', route: 'studio.quotations.index' },
];

export default function StudioSubnav({ active = 'cards' }) {
    return (
        <nav aria-label="Studio sections" className="app-tabs">
            {TABS.map((tab) => {
                const on = tab.id === active;
                return (
                    <Link
                        key={tab.id}
                        href={route(tab.route)}
                        className={'app-tab ' + (on ? 'app-tab-active' : '')}
                    >
                        {tab.label}
                    </Link>
                );
            })}
        </nav>
    );
}
