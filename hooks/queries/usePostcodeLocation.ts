import { useQuery } from "@tanstack/react-query";
import { type PostcodeLocation } from "@/types/general";

const fetchPostcodeLocation = async (postcode: string): Promise<PostcodeLocation> => {
    const cleaned = postcode.replace(/\s/g, "");
    const res = await fetch(`https://api.postcodes.io/postcodes/${cleaned}`);

    if(!res.ok) throw new Error("Postcode not found");
    const { result } = await res.json();

    return { latitude: result.latitude, longitude: result.longitude };
}

export const usePostcodeLocation = (postcode: string) => {
    return useQuery({
        queryKey: ["postcode-location", postcode],
        queryFn: () => fetchPostcodeLocation(postcode),
        enabled: !!postcode,
        staleTime: Infinity
    })
}


