"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SHELL_TABS = void 0;
/**
 * Onglets chrome du shell (Accueil / Services FAB / Profil).
 * History + Card viennent des plugins.
 * Les libellés français servent de clés de dictionnaire i18n (traduits à l'affichage).
 */
exports.SHELL_TABS = [
    {
        id: 'home',
        label: 'Accueil',
        icon: 'home-outline',
        route: '/tabs/home',
        order: 10
    },
    {
        id: 'services',
        label: 'Services',
        icon: 'apps',
        route: '/tabs/services',
        order: 50,
        fab: true
    },
    {
        id: 'profile',
        label: 'Profil',
        icon: 'person-outline',
        route: '/tabs/profile',
        order: 90
    }
];
