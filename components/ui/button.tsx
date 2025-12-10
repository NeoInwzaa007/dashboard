import * as React from "react"
// Removed unused import 
// Wait, I did NOT install class-variance-authority explicitly in the command I ran (I ran `npm install prisma ...`).
// I should verify if I installed class-variance-authority. I did NOT.
// So I will stick to simple CLSX for now, or just plain Tailwind string manipulation to avoid errors if I don't run install again.

// Actually simple button is fine.

import { cn } from "@/lib/utils"

const Button = React.forwardRef<
    HTMLButtonElement,
    React.ButtonHTMLAttributes<HTMLButtonElement>
>(({ className, ...props }, ref) => {
    return (
        <button
            className={cn(
                "inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50",
                "bg-blue-600 text-white hover:bg-blue-700 h-10 px-4 py-2", // Default style
                className
            )}
            ref={ref}
            {...props}
        />
    )
})
Button.displayName = "Button"

export { Button }
