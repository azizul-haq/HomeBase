import * as React from "react"
import { Eye, EyeOff } from "lucide-react"
import { cn } from "@/lib/utils"

const Input = React.forwardRef(({ className, type, passwordToggleClassName, ...props }, ref) => {
  const [showPassword, setShowPassword] = React.useState(false)

  if (type === "password") {
    return (
      <div className="relative w-full">
        <input
          type={showPassword ? "text" : "password"}
          className={cn(
            "flex h-10 w-full rounded-xl border border-[#C7D9D1] bg-white px-3.5 py-2 pr-10 text-sm text-[#0C2522] shadow-[0_1px_2px_rgba(18,59,54,0.02)] transition-all file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-[#55706C]/65 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3E8E7E]/25 focus-visible:border-[#3E8E7E] disabled:cursor-not-allowed disabled:opacity-50",
            className
          )}
          ref={ref}
          {...props}
        />
        <button
          type="button"
          onClick={() => setShowPassword((prev) => !prev)}
          disabled={props.disabled}
          className={cn(
            "absolute right-0 top-0 h-full px-3 text-[#55706C] hover:text-[#123B36] transition-colors focus:outline-none disabled:pointer-events-none disabled:opacity-50 flex items-center justify-center cursor-pointer select-none",
            passwordToggleClassName
          )}
          tabIndex={-1}
          aria-label={showPassword ? "Hide password" : "Show password"}
        >
          {showPassword ? (
            <EyeOff className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Eye className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      </div>
    )
  }

  return (
    <input
      type={type}
      className={cn(
        "flex h-10 w-full rounded-xl border border-[#C7D9D1] bg-white px-3.5 py-2 text-sm text-[#0C2522] shadow-[0_1px_2px_rgba(18,59,54,0.02)] transition-all file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-[#55706C]/65 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3E8E7E]/25 focus-visible:border-[#3E8E7E] disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      ref={ref}
      {...props}
    />
  )
})
Input.displayName = "Input"

const PasswordInput = React.forwardRef((props, ref) => (
  <Input type="password" ref={ref} {...props} />
))
PasswordInput.displayName = "PasswordInput"

export { Input, PasswordInput }
