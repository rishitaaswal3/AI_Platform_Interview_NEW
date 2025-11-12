// anantbutola/ai_platform_interview/AI_Platform_Interview-6c7080b19ce99e676f6aec9c3511249aa3910be2/components/FormField.tsx

import { Controller, Control, FieldValues, Path } from "react-hook-form";
import {
    FormItem,
    FormLabel,
    FormControl,
    FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";

interface FormFieldProps<T extends FieldValues> {
    control: Control<T>;
    name: Path<T>;
    label: string;
    placeholder?: string;
    type?: "text" | "email" | "password";
}

const FormField = <T extends FieldValues>({
                                              control,
                                              name,
                                              label,
                                              placeholder,
                                              type = "text",
                                          }: FormFieldProps<T>) => {
    return (
        <Controller
            control={control}
            name={name}
            render={({ field }) => (
                <FormItem>
                    <FormLabel className="label">{label}</FormLabel>
                    <div className="relative">
                        <FormControl>
                            <Input
                                className="input"
                                type={type}
                                placeholder={placeholder}
                                {...field}
                            />
                        </FormControl>
                        {type === 'email' && (
                            <span className="absolute inset-y-0 right-0 pr-3 flex items-center text-blue-500">✓</span>
                        )}
                        {type === 'password' && (
                            <span className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-500 cursor-pointer">👁️</span>
                        )}
                    </div>
                    <FormMessage />
                </FormItem>
            )}
        />
    );
};

export default FormField;