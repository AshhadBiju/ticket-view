import { buildLayout } from '@/mock-server/seed/layout-builder'
import type { Theatre } from '@/types/theatre'

type TheatreSeed = Omit<Theatre, 'totalSeats'>

/**
 * Fictional theatres, one per screen format, with realistic screen sizes and hall
 * dimensions. Each has its own layout so the seat map and 3D view differ.
 */
export const THEATRE_SEEDS: TheatreSeed[] = [
    {
        id: 'starlight-imax-kochi',
        name: 'Starlight IMAX',
        city: 'Kochi',
        address: 'Marine Drive, Ernakulam',
        screen: {
            name: 'IMAX Hall',
            format: 'IMAX',
            widthM: 22,
            heightM: 15.4,
            bottomEdgeM: 0.8,
            curveDepthM: 1.2,
        },
        geometry: {
            firstRowDistanceM: 6,
            rowSpacingM: 1.1,
            seatWidthM: 0.6,
            rowRiseM: 0.45,
            aisleWidthM: 1.2,
            ceilingHeightM: 18,
        },
        layout: buildLayout({
            tiers: [
                { id: 'classic', name: 'Classic', price: 300 },
                { id: 'prime', name: 'Prime', price: 450 },
                { id: 'recliner', name: 'Recliner', price: 750 },
            ],
            groups: [
                { rows: 'ABCD', tierId: 'classic', seatsPerRow: 24 },
                { rows: 'EFGHIJK', tierId: 'prime', seatsPerRow: 24 },
                { rows: 'LM', tierId: 'recliner', seatsPerRow: 16 },
            ],
            aislesAfter: [6, 18],
        }),
    },
    {
        id: 'aurora-epiq-kochi',
        name: 'Aurora EPIQ',
        city: 'Kochi',
        address: 'Lulu Mall, Edappally',
        screen: {
            name: 'EPIQ 1',
            format: 'EPIQ',
            widthM: 18,
            heightM: 7.6,
            bottomEdgeM: 1.4,
            curveDepthM: 0.6,
        },
        geometry: {
            firstRowDistanceM: 5.5,
            rowSpacingM: 1.1,
            seatWidthM: 0.58,
            rowRiseM: 0.35,
            aisleWidthM: 1.1,
            ceilingHeightM: 11,
        },
        layout: buildLayout({
            tiers: [
                { id: 'silver', name: 'Silver', price: 250 },
                { id: 'gold', name: 'Gold', price: 380 },
                { id: 'recliner', name: 'Recliner', price: 650 },
            ],
            groups: [
                { rows: 'ABC', tierId: 'silver', seatsPerRow: 20 },
                { rows: 'DEFGHI', tierId: 'gold', seatsPerRow: 20 },
                { rows: 'JK', tierId: 'recliner', seatsPerRow: 12 },
            ],
            aislesAfter: [4, 16],
        }),
    },
    {
        id: 'grand-palladium-bengaluru',
        name: 'Grand Palladium',
        city: 'Bengaluru',
        address: 'MG Road, Shanthala Nagar',
        screen: {
            name: 'Audi 2',
            format: 'SCOPE',
            widthM: 14,
            heightM: 5.85,
            bottomEdgeM: 1.3,
            curveDepthM: 0,
        },
        geometry: {
            firstRowDistanceM: 4.5,
            rowSpacingM: 1.0,
            seatWidthM: 0.55,
            rowRiseM: 0.3,
            aisleWidthM: 1.0,
            ceilingHeightM: 9,
        },
        layout: buildLayout({
            tiers: [
                { id: 'silver', name: 'Silver', price: 200 },
                { id: 'gold', name: 'Gold', price: 300 },
            ],
            groups: [
                { rows: 'ABCD', tierId: 'silver', seatsPerRow: 18 },
                { rows: 'EFGHIJ', tierId: 'gold', seatsPerRow: 18 },
            ],
            aislesAfter: [9],
        }),
    },
    {
        id: 'prism-screenx-bengaluru',
        name: 'Prism ScreenX',
        city: 'Bengaluru',
        address: 'Whitefield Main Road',
        screen: {
            name: 'ScreenX',
            format: 'SCREENX',
            widthM: 13,
            heightM: 5.45,
            bottomEdgeM: 1.3,
            curveDepthM: 0,
        },
        geometry: {
            firstRowDistanceM: 4.5,
            rowSpacingM: 1.0,
            seatWidthM: 0.56,
            rowRiseM: 0.3,
            aisleWidthM: 1.0,
            ceilingHeightM: 8.5,
        },
        layout: buildLayout({
            tiers: [
                { id: 'standard', name: 'Standard', price: 320 },
                { id: 'premium', name: 'Premium', price: 420 },
            ],
            groups: [
                { rows: 'ABCDE', tierId: 'standard', seatsPerRow: 16 },
                { rows: 'FGHIJ', tierId: 'premium', seatsPerRow: 16 },
            ],
            aislesAfter: [3, 13],
        }),
    },
    {
        id: 'onyx-led-mumbai',
        name: 'Onyx LED Studio',
        city: 'Mumbai',
        address: 'Lower Parel, Phoenix Mills',
        screen: {
            name: 'LED Studio',
            format: 'LED',
            widthM: 10.3,
            heightM: 5.4,
            bottomEdgeM: 1.2,
            curveDepthM: 0,
        },
        geometry: {
            firstRowDistanceM: 4,
            rowSpacingM: 1.15,
            seatWidthM: 0.6,
            rowRiseM: 0.3,
            aisleWidthM: 1.0,
            ceilingHeightM: 8,
        },
        layout: buildLayout({
            tiers: [
                { id: 'premium', name: 'Premium', price: 450 },
                { id: 'recliner', name: 'Recliner', price: 700 },
            ],
            groups: [
                { rows: 'ABCDEF', tierId: 'premium', seatsPerRow: 14 },
                { rows: 'GH', tierId: 'recliner', seatsPerRow: 10 },
            ],
            aislesAfter: [7],
        }),
    },
    {
        id: 'velvet-dolby-mumbai',
        name: 'Velvet Dolby Cinema',
        city: 'Mumbai',
        address: 'Bandra Kurla Complex',
        screen: {
            name: 'Dolby Cinema',
            format: 'DOLBY_CINEMA',
            widthM: 15,
            heightM: 6.3,
            bottomEdgeM: 1.3,
            curveDepthM: 0.3,
        },
        geometry: {
            firstRowDistanceM: 5,
            rowSpacingM: 1.4,
            seatWidthM: 0.75,
            rowRiseM: 0.4,
            aisleWidthM: 1.2,
            ceilingHeightM: 9.5,
        },
        layout: buildLayout({
            tiers: [{ id: 'recliner', name: 'Recliner', price: 600 }],
            groups: [{ rows: 'ABCDEFGHI', tierId: 'recliner', seatsPerRow: 14 }],
            aislesAfter: [2, 12],
        }),
    },
    {
        id: 'motion-4dx-chennai',
        name: 'Motion 4DX',
        city: 'Chennai',
        address: 'Anna Salai, Teynampet',
        screen: {
            name: '4DX',
            format: 'FOUR_DX',
            widthM: 11,
            heightM: 4.6,
            bottomEdgeM: 1.4,
            curveDepthM: 0,
        },
        geometry: {
            firstRowDistanceM: 4.5,
            rowSpacingM: 1.2,
            seatWidthM: 0.62,
            rowRiseM: 0.35,
            aisleWidthM: 1.1,
            ceilingHeightM: 8,
        },
        layout: buildLayout({
            tiers: [{ id: 'motion', name: '4DX Motion', price: 550 }],
            groups: [{ rows: 'ABCDEFG', tierId: 'motion', seatsPerRow: 12 }],
            aislesAfter: [4, 8],
        }),
    },
    {
        id: 'heritage-talkies-chennai',
        name: 'Heritage Talkies',
        city: 'Chennai',
        address: 'T. Nagar, Pondy Bazaar',
        screen: {
            name: 'Main Screen',
            format: 'FLAT',
            widthM: 9,
            heightM: 4.85,
            bottomEdgeM: 1.2,
            curveDepthM: 0,
        },
        geometry: {
            firstRowDistanceM: 3.5,
            rowSpacingM: 0.95,
            seatWidthM: 0.52,
            rowRiseM: 0.18,
            aisleWidthM: 0.9,
            ceilingHeightM: 7,
        },
        layout: buildLayout({
            tiers: [
                { id: 'first-class', name: 'First Class', price: 150 },
                { id: 'balcony', name: 'Balcony', price: 200 },
            ],
            groups: [
                { rows: 'ABCDEFG', tierId: 'first-class', seatsPerRow: 10 },
                { rows: 'HIJ', tierId: 'balcony', seatsPerRow: 10 },
            ],
            aislesAfter: [5],
        }),
    },
]
