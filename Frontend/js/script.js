tailwind.config = {
    darkMode: "class",
    theme: {
        extend: {
            colors: {
                "primary": "#135bec",
                "background-light": "#f6f6f8",
                "background-dark": "#101622",
            },
            fontFamily: {
                "display": ["Inter", "sans-serif"]
            },
            borderRadius: {
                "DEFAULT": "0.25rem",
                "lg": "0.5rem",
                "xl": "0.75rem",
                "2xl": "1rem",
                "3xl": "1.5rem",
                "4xl": "2rem",
                "full": "9999px"
            },
        },
    },
};

window.addEventListener('scroll', () => {
    if (window.scrollY > 50) {
        document.body.classList.add('scrolled');
    } else {
        document.body.classList.remove('scrolled');
    }
});

function togglePincodeModal() {
    const modal = document.getElementById('pincode-modal');
    if (modal) {
        modal.classList.toggle('hidden');
    }
}

async function applyPincode() {
    const input = document.getElementById('pincode-input');
    const display = document.getElementById('pincode-display');
    if (!input || !display) return;

    const val = input.value.trim();

    try {
        const response = await fetch('/validate_pincode', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ pincode: val })
        });
        const data = await response.json();

        if (!data.success) {
            alert(data.message);
            return;
        }

        display.innerText = val;
        togglePincodeModal();
        updatePharmaciesByPincode(val);

    } catch (error) {
        console.error('Error:', error);
        alert("An error occurred");
    }
}

async function updatePharmaciesByPincode(pincode) {
    const container = document.getElementById('pharmacies-container');
    if (!container) return;

    // Show loading state/clear current items if desired, here just appending logic
    container.innerHTML = '<div class="w-full text-center py-4 text-gray-500">Loading...</div>';

    try {
        const response = await fetch(`/get_pharmacies_by_pincode?pincode=${pincode}`);
        const pharmacies = await response.json();

        container.innerHTML = ''; // Clear container

        if (pharmacies.length > 0) {
            pharmacies.forEach(pharmacy => {
                const card = document.createElement('a');
                // The original code used url_for('login'), which is /login
                card.href = "/login";
                card.className = "min-w-[calc(40%-0.6rem)] sm:min-w-[calc(28%-0.7rem)] md:min-w-[calc(22%-0.75rem)] lg:min-w-[calc(18%-0.8rem)] flex-shrink-0 group flex flex-col items-center bg-gray-50 dark:bg-gray-800 rounded-xl p-3 border border-gray-100 dark:border-gray-700 hover:border-primary/50 hover:shadow-md transition-all cursor-pointer snap-start";
                card.innerHTML = `
                    <div class="w-full h-24 sm:h-28 md:h-32 rounded-lg overflow-hidden bg-white dark:bg-gray-700 mb-2 flex items-center justify-center relative">
                        <span class="material-symbols-outlined text-gray-300 !text-5xl">store</span>
                        <div class="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors duration-300"></div>
                    </div>
                    <h4 class="text-sm font-bold text-center text-gray-800 dark:text-gray-200 group-hover:text-primary transition-colors line-clamp-1">
                        ${pharmacy.name}
                    </h4>
                    <p class="text-xs text-gray-500 text-center line-clamp-1 w-full mt-1">
                        ${pharmacy.city} - ${pharmacy.pincode}
                    </p>
                `;
                container.appendChild(card);
            });
        } else {
            container.innerHTML = `<div class="w-full text-center py-4 text-gray-500">No pharmacies found at Pincode: ${pincode}.</div>`;
        }
    } catch (error) {
        console.error('Error fetching pharmacies:', error);
        container.innerHTML = '<div class="w-full text-center py-4 text-red-500">Error loading pharmacies.</div>';
    }
}
