#!/bin/bash
# Sync blog images to R2

BUCKET="askito-website-content"
LOCAL_DIR="content/images"
R2_DOMAIN="https://askito-website-content.askito.ai"

echo "Syncing images to R2..."

# Find all files in content/images and upload them
find "$LOCAL_DIR" -type f \( -name "*.jpg" -o -name "*.jpeg" -o -name "*.png" -o -name "*.gif" -o -name "*.webp" -o -name "*.svg" \) | while read -r file; do
    # Get the relative path (remove content/images/ prefix)
    relative_path="${file#$LOCAL_DIR/}"

    echo "Uploading: $relative_path"
    wrangler r2 object put "$BUCKET/$relative_path" --file="$file" --content-type="$(file --mime-type -b "$file")"
done

echo "Done! Images available at: $R2_DOMAIN"
