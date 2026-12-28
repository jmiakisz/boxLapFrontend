import { useQuery } from '@tanstack/react-query'
import { getShop } from '../api/shop'

export const useShop = () => useQuery({ queryKey: ['shop'], queryFn: getShop })
