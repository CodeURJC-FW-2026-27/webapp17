export const categories = [
    { key: 'starter', label: 'Entrante' },
    { key: 'sushi', label: 'Sushi' },
    { key: 'main', label: 'Principal' },
    { key: 'dessert', label: 'Postre' }
];

export const allergenOptions = [
    { key: 'gluten', label: 'Gluten' },
    { key: 'crustaceans', label: 'Crustáceos' },
    { key: 'eggs', label: 'Huevos' },
    { key: 'fish', label: 'Pescado' },
    { key: 'peanuts', label: 'Cacahuetes' },
    { key: 'soy', label: 'Soja' },
    { key: 'milk', label: 'Leche' },
    { key: 'nuts', label: 'Frutos de cáscara' },
    { key: 'celery', label: 'Apio' },
    { key: 'mustard', label: 'Mostaza' },
    { key: 'sesame', label: 'Sésamo' },
    { key: 'sulphites', label: 'Sulfitos' },
    { key: 'lupin', label: 'Altramuces' },
    { key: 'molluscs', label: 'Moluscos' }
];

export function categoryLabel(key) {
    for (const category of categories) {
        if (key === category.key) {
            return category.label;
        }
    }
}

export function allergenFields(selected) {
    const fields = [];
    for (const option of allergenOptions) {
        let checked = false;
        for (const key of selected) {
            if (key === option.key) {
                checked = true;
            }
        }
        fields.push({ key: option.key, label: option.label, checked });
    }
    return fields;
}
