// Add vacation periods here
const VACATION_PERIODS = [
    {
        start: [2025, 12, 24],  
        end: [2026, 1, 1]        
    },
    {
        start: [2026, 8, 10],  
        end: [2026, 8, 19]     
    },
    {
        start: [2026, 12, 22],
        end: [2026, 12, 26]
    },
];

// To add specific holiday dates that don't fall in vacation periods
const HOLIDAY_DATES = [
    {
        date: [2025, 11, 19],
        message: 'Opleiding'
    },
    {
        date: [2026, 7, 14],
        message: 'Gesloten wegens event'
    },
    {
        date: [2026, 12, 2],
        message: 'Opleiding'
    },
];

// Social links (pas aan als URL's wijzigen)
const STORE_LINKS = {
    facebook: "https://www.facebook.com/DCQBikes",
    instagram: "https://www.instagram.com/dcqbikes/",
    linkedin: "https://www.linkedin.com/company/dcqbikes",
};
